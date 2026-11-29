import pytest
from httpx import AsyncClient


async def get_token_for(client: AsyncClient, email: str, password: str) -> str:
    res = await client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, f"Login failed for {email}: {res.text}"
    return res.json()["access_token"]


@pytest.mark.asyncio
async def test_ai_feedback_permissions(client: AsyncClient):
    coord_token = await get_token_for(client, "coordinator@sahayog.test", "Coordinator123!")
    citizen_token = await get_token_for(client, "citizen@sahayog.test", "Citizen123!")

    # 1. Create an incident
    create_res = await client.post(
        "/api/v1/incidents",
        json={
            "description": "Flash flood in riverbank area. 12 people evacuated.",
            "crisis_type": "flood",
            "people_affected": 12,
            "immediate_needs": ["shelter"],
            "vulnerable_groups": ["children"],
            "location_text": "Barahakshetra",
            "district": "Sunsari"
        },
        headers={"Authorization": f"Bearer {citizen_token}"}
    )
    assert create_res.status_code == 201
    inc_id = create_res.json()["id"]

    feedback_payload = {
        "crisis_type_verdict": "correct",
        "people_affected_verdict": "corrected",
        "people_affected_corrected": 15,
        "needs_verdict": "correct",
        "vulnerable_groups_verdict": "correct",
        "notes": "Verified count with local police post."
    }

    # 2. Citizen tries to submit feedback -> 403 Forbidden
    res_citizen = await client.post(
        f"/api/v1/incidents/{inc_id}/ai-feedback",
        json=feedback_payload,
        headers={"Authorization": f"Bearer {citizen_token}"}
    )
    assert res_citizen.status_code == 403

    # 3. Unauthenticated request -> 401 Unauthorized
    client.cookies.clear()
    res_unauth = await client.post(
        f"/api/v1/incidents/{inc_id}/ai-feedback",
        json=feedback_payload
    )
    assert res_unauth.status_code == 401

    # 4. Coordinator submits feedback -> 201 Created
    res_coord = await client.post(
        f"/api/v1/incidents/{inc_id}/ai-feedback",
        json=feedback_payload,
        headers={"Authorization": f"Bearer {coord_token}"}
    )
    assert res_coord.status_code == 201
    data = res_coord.json()
    assert data["incident_id"] == inc_id
    assert data["people_affected_verdict"] == "corrected"
    assert data["people_affected_corrected"] == 15


@pytest.mark.asyncio
async def test_ai_accuracy_calculation(client: AsyncClient):
    coord_token = await get_token_for(client, "coordinator@sahayog.test", "Coordinator123!")

    # 1. Create 2 incidents
    inc_ids = []
    for i in range(2):
        create_res = await client.post(
            "/api/v1/incidents",
            json={
                "description": f"Incident {i} description with sufficient text for validation.",
                "crisis_type": "landslide",
                "location_text": "Dharan",
                "district": "Sunsari"
            },
            headers={"Authorization": f"Bearer {coord_token}"}
        )
        assert create_res.status_code == 201
        inc_ids.append(create_res.json()["id"])

    # 2. Submit feedback for incident 1: all correct
    fb1 = {
        "crisis_type_verdict": "correct",
        "people_affected_verdict": "correct",
        "needs_verdict": "correct",
        "vulnerable_groups_verdict": "correct"
    }
    res1 = await client.post(
        f"/api/v1/incidents/{inc_ids[0]}/ai-feedback",
        json=fb1,
        headers={"Authorization": f"Bearer {coord_token}"}
    )
    assert res1.status_code == 201

    # 3. Submit feedback for incident 2: crisis_type wrong, others correct
    fb2 = {
        "crisis_type_verdict": "wrong",
        "crisis_type_corrected": "flood",
        "people_affected_verdict": "correct",
        "needs_verdict": "correct",
        "vulnerable_groups_verdict": "correct"
    }
    res2 = await client.post(
        f"/api/v1/incidents/{inc_ids[1]}/ai-feedback",
        json=fb2,
        headers={"Authorization": f"Bearer {coord_token}"}
    )
    assert res2.status_code == 201

    # 4. Fetch accuracy analytics
    acc_res = await client.get(
        "/api/v1/analytics/ai-accuracy",
        headers={"Authorization": f"Bearer {coord_token}"}
    )
    assert acc_res.status_code == 200
    acc_data = acc_res.json()

    assert acc_data["total_feedback_count"] >= 2
    fields = acc_data["fields"]
    assert "crisis_type" in fields
    assert "people_affected" in fields
    assert "needs" in fields
    assert "vulnerable_groups" in fields

    # There should be at least 1 wrong crisis_type
    assert fields["crisis_type"]["wrong"] >= 1
    assert fields["people_affected"]["correct"] >= 2
