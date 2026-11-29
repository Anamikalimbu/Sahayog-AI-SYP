import pytest
from httpx import AsyncClient


async def get_token_for(client: AsyncClient, email: str, password: str) -> str:
    res = await client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, f"Login failed for {email}: {res.text}"
    return res.json()["access_token"]


@pytest.mark.asyncio
async def test_sitrep_pdf_export_and_rbac(client: AsyncClient):
    coord_token = await get_token_for(client, "coordinator@sahayog.test", "Coordinator123!")
    admin_token = await get_token_for(client, "admin@sahayog.test", "Admin123!")
    citizen_token = await get_token_for(client, "citizen@sahayog.test", "Citizen123!")

    # 1. Unauthenticated request -> 401
    client.cookies.clear()
    res_unauth = await client.get("/api/v1/analytics/sitrep.pdf")
    assert res_unauth.status_code == 401

    # 2. Citizen request -> 403 Forbidden (coordinator/admin only)
    res_citizen = await client.get(
        "/api/v1/analytics/sitrep.pdf",
        headers={"Authorization": f"Bearer {citizen_token}"}
    )
    assert res_citizen.status_code == 403

    # 3. Coordinator request -> 200 OK with valid PDF
    res_coord = await client.get(
        "/api/v1/analytics/sitrep.pdf",
        headers={"Authorization": f"Bearer {coord_token}"}
    )
    assert res_coord.status_code == 200
    assert "application/pdf" in res_coord.headers.get("content-type", "")
    assert res_coord.content.startswith(b"%PDF-")
    assert len(res_coord.content) > 500

    # 4. Coordinator with district and date filters -> 200 OK
    res_filtered = await client.get(
        "/api/v1/analytics/sitrep.pdf?district=Sunsari&from=2026-01-01&to=2026-12-31",
        headers={"Authorization": f"Bearer {coord_token}"}
    )
    assert res_filtered.status_code == 200
    assert res_filtered.content.startswith(b"%PDF-")

    # 5. Admin request -> 200 OK with valid PDF
    res_admin = await client.get(
        "/api/v1/analytics/sitrep.pdf",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert res_admin.status_code == 200
    assert res_admin.content.startswith(b"%PDF-")

    # 6. Verify existing CSV export still works
    res_csv = await client.get(
        "/api/v1/analytics/export/csv",
        headers={"Authorization": f"Bearer {coord_token}"}
    )
    assert res_csv.status_code == 200
    assert "text/csv" in res_csv.headers.get("content-type", "")
    assert "Public ID" in res_csv.text
