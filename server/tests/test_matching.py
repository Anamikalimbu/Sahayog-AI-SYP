import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_volunteer_and_resource_recommendation_flow(client: AsyncClient):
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

    # 3. Create a severe flood incident in Sunsari
    inc_res = await client.post("/api/v1/incidents", json={
        "description": "Urgent flood in Itahari Ward 4, people trapped, swiftwater rescue and boats needed",
        "crisis_type": "flood",
        "people_affected": 15,
        "immediate_needs": ["rescue", "boat", "clean water"],
        "vulnerable_groups": ["children"],
        "latitude": 26.8378,
        "longitude": 87.1592,
        "location_text": "Itahari Ward 4",
        "district": "Sunsari"
    }, headers=citizen_headers)
    assert inc_res.status_code == 201
    inc_id = inc_res.json()["id"]

    # 4. Citizen tries to get recommendations -> 403 Forbidden
    cit_rec = await client.get(f"/api/v1/incidents/{inc_id}/recommendations", headers=citizen_headers)
    assert cit_rec.status_code == 403

    # 5. Coordinator requests recommendations -> 200 OK
    coord_rec = await client.get(f"/api/v1/incidents/{inc_id}/recommendations", headers=coord_headers)
    assert coord_rec.status_code == 200
    rec_data = coord_rec.json()

    assert "recommended_volunteers" in rec_data
    assert "recommended_resources" in rec_data
    assert len(rec_data["recommended_volunteers"]) > 0

    top_vol = rec_data["recommended_volunteers"][0]
    assert "match_score" in top_vol
    assert "distance_km" in top_vol
    assert "recommendation_rationale" in top_vol

    # Check that recommended resources include boats/water/relief items
    assert len(rec_data["recommended_resources"]) > 0
    top_res = rec_data["recommended_resources"][0]
    assert "available_quantity" in top_res
    assert "suggested_dispatch_quantity" in top_res
