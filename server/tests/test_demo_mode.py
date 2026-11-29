import pytest
from httpx import AsyncClient
from app.core.config import settings


@pytest.mark.asyncio
async def test_demo_login_disabled_when_production_and_demo_mode_false(client: AsyncClient):
    orig_env = settings.ENVIRONMENT
    orig_demo = settings.DEMO_MODE
    try:
        settings.ENVIRONMENT = "production"
        settings.DEMO_MODE = False

        res = await client.post("/api/v1/auth/demo-login", json={"role": "citizen"})
        assert res.status_code == 403
        assert "disabled in production" in res.json()["detail"].lower()
    finally:
        settings.ENVIRONMENT = orig_env
        settings.DEMO_MODE = orig_demo


@pytest.mark.asyncio
async def test_demo_login_works_for_all_seeded_roles(client: AsyncClient):
    orig_env = settings.ENVIRONMENT
    orig_demo = settings.DEMO_MODE
    try:
        settings.ENVIRONMENT = "development"
        settings.DEMO_MODE = True

        roles = [
            ("citizen", "citizen@sahayog.test"),
            ("volunteer", "volunteer@sahayog.test"),
            ("coordinator", "coordinator@sahayog.test"),
            ("admin", "admin@sahayog.test"),
        ]

        for role_key, expected_email in roles:
            client.cookies.clear()
            res = await client.post("/api/v1/auth/demo-login", json={"role": role_key})
            assert res.status_code == 200, f"Failed for {role_key}: {res.text}"
            data = res.json()
            assert "access_token" in data
            assert data["token_type"] == "bearer"
            assert data["user"]["email"] == expected_email
            assert data["user"]["role"] == role_key
    finally:
        settings.ENVIRONMENT = orig_env
        settings.DEMO_MODE = orig_demo


@pytest.mark.asyncio
async def test_demo_login_invalid_role(client: AsyncClient):
    res = await client.post("/api/v1/auth/demo-login", json={"role": "superman"})
    assert res.status_code in [400, 422]


@pytest.mark.asyncio
async def test_reset_demo_data_endpoint(client: AsyncClient):
    # 1. Admin logs in via demo-login
    admin_res = await client.post("/api/v1/auth/demo-login", json={"role": "admin"})
    assert admin_res.status_code == 200
    admin_token = admin_res.json()["access_token"]

    # 2. Citizen logs in via demo-login
    citizen_res = await client.post("/api/v1/auth/demo-login", json={"role": "citizen"})
    assert citizen_res.status_code == 200
    citizen_token = citizen_res.json()["access_token"]

    # 3. Citizen cannot reset demo data (403 Forbidden)
    res_citizen = await client.post(
        "/api/v1/admin/reset-demo-data",
        headers={"Authorization": f"Bearer {citizen_token}"}
    )
    assert res_citizen.status_code == 403

    # 4. Admin resets demo data successfully (200 OK)
    res_admin = await client.post(
        "/api/v1/admin/reset-demo-data",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert res_admin.status_code == 200
    assert "re-seeded" in res_admin.json()["message"].lower()

    # 5. Disabled in production when DEMO_MODE is False
    orig_env = settings.ENVIRONMENT
    orig_demo = settings.DEMO_MODE
    try:
        settings.ENVIRONMENT = "production"
        settings.DEMO_MODE = False
        res_prod = await client.post(
            "/api/v1/admin/reset-demo-data",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert res_prod.status_code == 403
    finally:
        settings.ENVIRONMENT = orig_env
        settings.DEMO_MODE = orig_demo
