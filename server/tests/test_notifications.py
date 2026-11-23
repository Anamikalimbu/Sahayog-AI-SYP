import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app

pytestmark = pytest.mark.asyncio


async def test_notifications_flow():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Login as volunteer who has seeded notifications
        v_login = await client.post(
            "/api/v1/auth/login",
            json={"email": "volunteer@sahayog.test", "password": "Volunteer123!"}
        )
        assert v_login.status_code == 200

        # Check unread count
        count_res = await client.get("/api/v1/notifications/unread-count")
        assert count_res.status_code == 200
        initial_unread = count_res.json()["unread_count"]
        assert initial_unread >= 1

        # List notifications
        list_res = await client.get("/api/v1/notifications")
        assert list_res.status_code == 200
        notifications = list_res.json()
        assert len(notifications) >= 1
        notif_id = notifications[0]["id"]

        # Mark single notification as read
        read_res = await client.post(f"/api/v1/notifications/{notif_id}/read")
        assert read_res.status_code == 200
        assert read_res.json()["is_read"] is True

        # Send test notification
        test_res = await client.post(
            "/api/v1/notifications/test",
            json={"title": "Test Alert", "body": "Flash flood warning simulation"}
        )
        assert test_res.status_code == 200
        assert test_res.json()["title"] == "Test Alert"

        # Mark all read
        all_read_res = await client.post("/api/v1/notifications/read-all")
        assert all_read_res.status_code == 200

        # Unread count should now be 0
        after_count = await client.get("/api/v1/notifications/unread-count")
        assert after_count.json()["unread_count"] == 0
