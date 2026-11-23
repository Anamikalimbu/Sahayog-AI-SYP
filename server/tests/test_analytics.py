import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_analytics_overview_and_csv_export(client: AsyncClient):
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

    # 3. Citizen accessing analytics -> 403 Forbidden
    cit_overview = await client.get("/api/v1/analytics/overview", headers=citizen_headers)
    assert cit_overview.status_code == 403

    cit_csv = await client.get("/api/v1/analytics/export/csv", headers=citizen_headers)
    assert cit_csv.status_code == 403

    # 4. Coordinator accessing analytics overview -> 200 OK
    coord_overview = await client.get("/api/v1/analytics/overview", headers=coord_headers)
    assert coord_overview.status_code == 200
    data = coord_overview.json()

    assert "incidents" in data
    assert "by_crisis_type" in data
    assert "by_priority_label" in data
    assert "tasks" in data
    assert "volunteers" in data
    assert "resources_by_category" in data
    assert data["incidents"]["total"] >= 1

    # 5. Coordinator downloading situation report CSV
    coord_csv = await client.get("/api/v1/analytics/export/csv", headers=coord_headers)
    assert coord_csv.status_code == 200
    assert "text/csv" in coord_csv.headers["content-type"]
    csv_text = coord_csv.text
    assert "Public ID" in csv_text
    assert "Crisis Type" in csv_text
    assert "SG-" in csv_text
