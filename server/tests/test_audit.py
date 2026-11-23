import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app

pytestmark = pytest.mark.asyncio


async def test_audit_logs_listing_and_rbac():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Non-admin access should be denied
        coord_login = await client.post(
            "/api/v1/auth/login",
            json={"email": "coordinator@sahayog.test", "password": "Coordinator123!"}
        )
        assert coord_login.status_code == 200

        coord_audit_res = await client.get("/api/v1/audit")
        assert coord_audit_res.status_code == 403

        # Admin access should succeed
        admin_login = await client.post(
            "/api/v1/auth/login",
            json={"email": "admin@sahayog.test", "password": "Admin123!"}
        )
        assert admin_login.status_code == 200

        admin_audit_res = await client.get("/api/v1/audit")
        assert admin_audit_res.status_code == 200
        data = admin_audit_res.json()
        assert "items" in data
        assert data["total"] >= 1
