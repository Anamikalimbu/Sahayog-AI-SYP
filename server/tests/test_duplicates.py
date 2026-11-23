import pytest
from httpx import AsyncClient
from app.services.duplicates import haversine_distance_meters, compute_text_similarity


def test_haversine_distance():
    # Identical points -> 0 meters
    assert haversine_distance_meters(26.8378, 87.1592, 26.8378, 87.1592) == 0.0

    # Approx 100 meters offset
    dist = haversine_distance_meters(26.8378, 87.1592, 26.8385, 87.1595)
    assert 50 < dist < 200


def test_compute_text_similarity():
    # Identical texts
    t1 = "Flood in Itahari Ward 4, trapped families need rescue boats"
    assert compute_text_similarity(t1, t1) == 1.0

    # High similarity
    t2 = "Ward 4 Itahari flood, families trapped on roof, urgent rescue boat"
    sim = compute_text_similarity(t1, t2)
    assert sim >= 0.45

    # Completely different texts
    t3 = "Fire in mountain forest area far away"
    assert compute_text_similarity(t1, t3) < 0.20


@pytest.mark.asyncio
async def test_duplicate_detection_and_merge_flow(client: AsyncClient):
    # 1. Login as coordinator
    coord_login = await client.post("/api/v1/auth/login", json={
        "email": "coordinator@sahayog.test",
        "password": "Coordinator123!"
    })
    assert coord_login.status_code == 200
    coord_token = coord_login.json()["access_token"]
    coord_headers = {"Authorization": f"Bearer {coord_token}"}

    # 2. Login as citizen
    citizen_login = await client.post("/api/v1/auth/login", json={
        "email": "citizen@sahayog.test",
        "password": "Citizen123!"
    })
    assert citizen_login.status_code == 200
    citizen_token = citizen_login.json()["access_token"]
    citizen_headers = {"Authorization": f"Bearer {citizen_token}"}

    # 3. Citizen attempts to call duplicate detection endpoint -> 403 Forbidden
    citizen_cand_res = await client.get("/api/v1/incidents/duplicates/candidates", headers=citizen_headers)
    assert citizen_cand_res.status_code == 403

    # 4. Create two localized flood reports within 150m of each other
    rep1_res = await client.post("/api/v1/incidents", json={
        "description": "Severe flood in Itahari Ward 4, 10 people trapped on roof, need rescue boat",
        "crisis_type": "flood",
        "people_affected": 10,
        "immediate_needs": ["rescue", "boat"],
        "vulnerable_groups": ["children"],
        "latitude": 26.8378,
        "longitude": 87.1592,
        "location_text": "Itahari Ward 4",
        "district": "Sunsari"
    }, headers=citizen_headers)
    assert rep1_res.status_code == 201
    inc1 = rep1_res.json()

    rep2_res = await client.post("/api/v1/incidents", json={
        "description": "Itahari Ward 4 flood water rising, residents trapped, emergency rescue needed",
        "crisis_type": "flood",
        "people_affected": 8,
        "immediate_needs": ["rescue", "clean water"],
        "vulnerable_groups": ["elderly"],
        "latitude": 26.8383,
        "longitude": 87.1596,
        "location_text": "Itahari Ward 4 near Chowk",
        "district": "Sunsari"
    }, headers=citizen_headers)
    assert rep2_res.status_code == 201
    inc2 = rep2_res.json()

    # 5. Coordinator queries duplicate candidates
    cand_res = await client.get("/api/v1/incidents/duplicates/candidates", headers=coord_headers)
    assert cand_res.status_code == 200
    candidates = cand_res.json()

    # Check if our pair is detected
    pair_found = any(
        (c["primary_incident"]["id"] in [inc1["id"], inc2["id"]] and
         c["duplicate_incident"]["id"] in [inc1["id"], inc2["id"]])
        for c in candidates
    )
    assert pair_found is True

    # 6. Execute merge: primary=inc1, duplicate=inc2
    merge_res = await client.post(
        f"/api/v1/incidents/{inc1['id']}/merge/{inc2['id']}",
        headers=coord_headers
    )
    assert merge_res.status_code == 200
    merged = merge_res.json()

    # Needs should be union of ["rescue", "boat", "clean water"]
    assert "boat" in merged["immediate_needs"]
    assert "clean water" in merged["immediate_needs"]
    assert "children" in merged["vulnerable_groups"]
    assert "elderly" in merged["vulnerable_groups"]

    # Check duplicate incident status is now closed
    dup_check = await client.get(f"/api/v1/incidents/{inc2['id']}", headers=coord_headers)
    assert dup_check.status_code == 200
    dup_data = dup_check.json()
    assert dup_data["status"] == "closed"
    assert dup_data["duplicate_of_id"] == inc1["id"]
