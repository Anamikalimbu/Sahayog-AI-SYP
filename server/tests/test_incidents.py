import uuid
import pytest
from httpx import AsyncClient


async def get_token_for(client: AsyncClient, email: str, password: str) -> str:
    res = await client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, f"Login failed for {email}: {res.text}"
    return res.json()["access_token"]


@pytest.mark.asyncio
async def test_incident_creation_and_idempotency(client: AsyncClient):
    citizen_token = await get_token_for(client, "citizen@sahayog.test", "Citizen123!")
    client_uuid = str(uuid.uuid4())

    payload = {
        "description": "Rising floodwaters in Chatara riverside. 5 houses inundated. Need rescue boat.",
        "crisis_type": "flood",
        "people_affected": 20,
        "immediate_needs": ["rescue", "water"],
        "vulnerable_groups": ["children"],
        "latitude": 26.8378,
        "longitude": 87.1592,
        "location_text": "Chatara, Sunsari",
        "district": "Sunsari",
        "client_uuid": client_uuid
    }

    # First submission
    res1 = await client.post(
        "/api/v1/incidents",
        json=payload,
        headers={"Authorization": f"Bearer {citizen_token}"}
    )
    assert res1.status_code == 201
    data1 = res1.json()
    assert data1["public_id"].startswith("SG-")
    assert data1["client_uuid"] == client_uuid
    assert data1["priority_score"] > 50

    # Idempotent re-submission with same client_uuid
    res2 = await client.post(
        "/api/v1/incidents",
        json=payload,
        headers={"Authorization": f"Bearer {citizen_token}"}
    )
    # Must return 201 or 200 with the exact same ID
    assert res2.status_code in [200, 201]
    data2 = res2.json()
    assert data2["id"] == data1["id"]
    assert data2["public_id"] == data1["public_id"]


@pytest.mark.asyncio
async def test_incident_role_visibility(client: AsyncClient):
    citizen_token = await get_token_for(client, "citizen@sahayog.test", "Citizen123!")
    coord_token = await get_token_for(client, "coordinator@sahayog.test", "Coordinator123!")

    # Citizen lists incidents -> only sees own
    citizen_res = await client.get("/api/v1/incidents", headers={"Authorization": f"Bearer {citizen_token}"})
    assert citizen_res.status_code == 200
    citizen_items = citizen_res.json()["items"]

    # Coordinator lists incidents -> sees all seeded incidents
    coord_res = await client.get("/api/v1/incidents", headers={"Authorization": f"Bearer {coord_token}"})
    assert coord_res.status_code == 200
    coord_items = coord_res.json()["items"]
    assert len(coord_items) >= len(citizen_items)


@pytest.mark.asyncio
async def test_incident_verification_flow(client: AsyncClient):
    coord_token = await get_token_for(client, "coordinator@sahayog.test", "Coordinator123!")

    # List incidents
    list_res = await client.get("/api/v1/incidents", headers={"Authorization": f"Bearer {coord_token}"})
    assert list_res.status_code == 200
    incidents = list_res.json()["items"]
    assert len(incidents) > 0
    target_inc = incidents[0]

    # Verify incident
    verify_res = await client.post(
        f"/api/v1/incidents/{target_inc['id']}/verify",
        headers={"Authorization": f"Bearer {coord_token}"}
    )
    assert verify_res.status_code == 200
    assert verify_res.json()["verification_state"] == "verified"
    assert verify_res.json()["status"] == "verified"


@pytest.mark.asyncio
async def test_public_status_tracking(client: AsyncClient):
    # Public tracking should work without authorization headers
    track_res = await client.get("/api/v1/incidents/track/SG-0001")
    assert track_res.status_code == 200
    data = track_res.json()
    assert data["public_id"] == "SG-0001"
    assert "status" in data
    assert "priority_label" in data
