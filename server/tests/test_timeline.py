import pytest
from httpx import AsyncClient


async def get_token_for(client: AsyncClient, email: str, password: str) -> str:
    res = await client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, f"Login failed for {email}: {res.text}"
    return res.json()["access_token"]


@pytest.mark.asyncio
async def test_timeline_access_rules(client: AsyncClient):
    admin_token = await get_token_for(client, "admin@sahayog.test", "Admin123!")
    coord_token = await get_token_for(client, "coordinator@sahayog.test", "Coordinator123!")
    citizen_token = await get_token_for(client, "citizen@sahayog.test", "Citizen123!")

    # 1. Create an incident as citizen
    create_res = await client.post(
        "/api/v1/incidents",
        json={
            "description": "Flooding near residential school in Inaruwa. Need sandbags.",
            "crisis_type": "flood",
            "people_affected": 15,
            "immediate_needs": ["sandbags", "shelter"],
            "vulnerable_groups": ["children"],
            "location_text": "Inaruwa Ward 3",
            "district": "Sunsari"
        },
        headers={"Authorization": f"Bearer {citizen_token}"}
    )
    assert create_res.status_code == 201
    inc_data = create_res.json()
    inc_id = inc_data["id"]
    public_id = inc_data["public_id"]

    # 2. Coordinator can access full timeline
    res_coord = await client.get(
        f"/api/v1/incidents/{inc_id}/timeline",
        headers={"Authorization": f"Bearer {coord_token}"}
    )
    assert res_coord.status_code == 200
    events_coord = res_coord.json()
    assert len(events_coord) >= 1
    assert events_coord[0]["event_type"] == "reported"

    # 3. Admin can access full timeline
    res_admin = await client.get(
        f"/api/v1/incidents/{inc_id}/timeline",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert res_admin.status_code == 200

    # 4. Citizen can access own incident timeline by UUID
    res_own = await client.get(
        f"/api/v1/incidents/{inc_id}/timeline",
        headers={"Authorization": f"Bearer {citizen_token}"}
    )
    assert res_own.status_code == 200

    # 5. Citizen can access tracked incident via public ID (SG-xxxx)
    res_tracked = await client.get(
        f"/api/v1/incidents/{public_id}/timeline",
        headers={"Authorization": f"Bearer {citizen_token}"}
    )
    assert res_tracked.status_code == 200

    # 6. Another citizen cannot access someone else's incident by UUID
    # Register second citizen
    reg_res = await client.post("/api/v1/auth/register", json={
        "email": "citizen2_timeline@test.com",
        "full_name": "Citizen Two",
        "password": "Password123!",
        "role": "citizen"
    })
    assert reg_res.status_code == 201
    citizen2_token = await get_token_for(client, "citizen2_timeline@test.com", "Password123!")

    res_forbidden = await client.get(
        f"/api/v1/incidents/{inc_id}/timeline",
        headers={"Authorization": f"Bearer {citizen2_token}"}
    )
    assert res_forbidden.status_code == 403

    # But second citizen CAN track it by public code
    res_citizen2_tracked = await client.get(
        f"/api/v1/incidents/{public_id}/timeline",
        headers={"Authorization": f"Bearer {citizen2_token}"}
    )
    assert res_citizen2_tracked.status_code == 200

    # 7. Unauthenticated user cannot access by UUID without public tracking code
    client.cookies.clear()
    res_unauth_uuid = await client.get(f"/api/v1/incidents/{inc_id}/timeline")
    assert res_unauth_uuid.status_code == 401

    # But unauthenticated user CAN track by public code
    res_unauth_pub = await client.get(f"/api/v1/incidents/{public_id}/timeline")
    assert res_unauth_pub.status_code == 200


@pytest.mark.asyncio
async def test_timeline_event_ordering_and_content(client: AsyncClient):
    coord_token = await get_token_for(client, "coordinator@sahayog.test", "Coordinator123!")
    citizen_token = await get_token_for(client, "citizen@sahayog.test", "Citizen123!")

    # 1. Create incident
    create_res = await client.post(
        "/api/v1/incidents",
        json={
            "description": "Fire breakout in market area. Need emergency fire engine.",
            "crisis_type": "fire",
            "people_affected": 30,
            "immediate_needs": ["fire_extinguisher"],
            "vulnerable_groups": ["elderly"],
            "location_text": "Dharan Main Bazaar",
            "district": "Sunsari"
        },
        headers={"Authorization": f"Bearer {citizen_token}"}
    )
    assert create_res.status_code == 201
    inc = create_res.json()
    inc_id = inc["id"]

    # 2. Coordinator verifies incident
    verify_res = await client.post(
        f"/api/v1/incidents/{inc_id}/verify",
        headers={"Authorization": f"Bearer {coord_token}"}
    )
    assert verify_res.status_code == 200

    # 3. Coordinator edits incident
    edit_res = await client.patch(
        f"/api/v1/incidents/{inc_id}",
        json={"coordinator_notes": "Fire service en route from Itahari."},
        headers={"Authorization": f"Bearer {coord_token}"}
    )
    assert edit_res.status_code == 200

    # 4. Fetch timeline
    timeline_res = await client.get(
        f"/api/v1/incidents/{inc_id}/timeline",
        headers={"Authorization": f"Bearer {coord_token}"}
    )
    assert timeline_res.status_code == 200
    events = timeline_res.json()

    assert len(events) >= 3
    event_types = [e["event_type"] for e in events]
    assert "reported" in event_types
    assert "verified" in event_types
    assert "edited" in event_types

    # Event ordering check: strictly chronological (ascending timestamps)
    for i in range(len(events) - 1):
        t1 = events[i]["timestamp"]
        t2 = events[i + 1]["timestamp"]
        assert t1 <= t2, f"Events out of order: {events[i]} after {events[i + 1]}"

    # Each event has actor role and human-readable label
    for e in events:
        assert "label" in e and len(e["label"]) > 0
        assert "timestamp" in e
        assert "actor_role" in e
        # No personal data exposed
        assert "email" not in e
        assert "password" not in e
        assert "phone" not in e
