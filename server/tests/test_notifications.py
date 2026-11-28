import pytest
import pytest_asyncio
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio


@pytest_asyncio.fixture
async def sample_notification(client: AsyncClient):
    # Login as volunteer and create a fresh test notification for this test
    v_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "volunteer@sahayog.test", "password": "Volunteer123!"}
    )
    assert v_login.status_code == 200

    create_res = await client.post(
        "/api/v1/notifications/test",
        json={"title": "Fixture Alert", "body": "Initial test notification for test independence"}
    )
    assert create_res.status_code == 200
    return create_res.json()


async def test_notifications_flow(client: AsyncClient, sample_notification):
    # Check unread count is at least 1 due to sample_notification fixture
    count_res = await client.get("/api/v1/notifications/unread-count")
    assert count_res.status_code == 200
    initial_unread = count_res.json()["unread_count"]
    assert initial_unread >= 1

    # List notifications
    list_res = await client.get("/api/v1/notifications")
    assert list_res.status_code == 200
    notifications = list_res.json()
    assert len(notifications) >= 1
    notif_id = sample_notification["id"]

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
