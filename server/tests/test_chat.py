import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app

pytestmark = pytest.mark.asyncio


async def test_chat_starters_and_contacts():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # 1. Starters
        res = await client.get("/api/v1/chat/starters")
        assert res.status_code == 200
        starters = res.json()
        assert isinstance(starters, list)
        assert len(starters) >= 4
        assert "text" in starters[0]
        assert "icon" in starters[0]

        # 2. Emergency Contacts
        c_res = await client.get("/api/v1/chat/contacts")
        assert c_res.status_code == 200
        contacts = c_res.json()
        assert isinstance(contacts, list)
        assert len(contacts) >= 3
        numbers = [c["number"] for c in contacts]
        assert "100" in numbers  # Nepal Police
        assert "102" in numbers  # Ambulance


async def test_chat_disaster_queries_and_bilingual():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # 1. English flood safety query
        flood_res = await client.post(
            "/api/v1/chat",
            json={"message": "What should I do during rising floodwaters in Sunsari?"}
        )
        assert flood_res.status_code == 200
        flood_data = flood_res.json()
        assert "reply" in flood_data
        assert any(w in flood_data["reply"].lower() for w in ["flood", "high ground", "water", "safe"])
        assert len(flood_data["suggested_actions"]) >= 1

        # 2. Nepali query
        nepali_res = await client.post(
            "/api/v1/chat",
            json={"message": "नमस्ते, बाढी आउँदा ज्यान कसरी जोगाउने?"}
        )
        assert nepali_res.status_code == 200
        nepali_data = nepali_res.json()
        assert nepali_data["language_detected"] == "ne"
        assert "reply" in nepali_data
        assert any(w in nepali_data["reply"] for w in ["बाढी", "उच्च", "सुरक्षा", "पानी"])

        # 3. Emergency hotlines query
        contact_res = await client.post(
            "/api/v1/chat",
            json={"message": "What is the phone number of the police and ambulance in Nepal?"}
        )
        assert contact_res.status_code == 200
        contact_data = contact_res.json()
        assert "100" in contact_data["reply"]
        assert "102" in contact_data["reply"]
        assert len(contact_data["emergency_contacts"]) >= 2


async def test_chat_incident_status_lookup():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Login as coordinator to get an existing incident
        login_res = await client.post(
            "/api/v1/auth/login",
            json={"email": "coordinator@sahayog.test", "password": "Coordinator123!"}
        )
        assert login_res.status_code == 200
        token = login_res.json()["access_token"]

        inc_res = await client.get("/api/v1/incidents", headers={"Authorization": f"Bearer {token}"})
        assert inc_res.status_code == 200
        incidents = inc_res.json()["items"]
        assert len(incidents) >= 1
        target_inc = incidents[0]
        target_pid = target_inc["public_id"]

        # Query chat bot for that incident
        lookup_res = await client.post(
            "/api/v1/chat",
            json={"message": f"Can you check the current status of incident {target_pid}?"}
        )
        assert lookup_res.status_code == 200
        lookup_data = lookup_res.json()
        assert target_pid in lookup_data["reply"]
        assert target_inc["title"] in lookup_data["reply"]

        # Query chat bot with non-existent incident code
        fake_res = await client.post(
            "/api/v1/chat",
            json={"message": "What is the status of SG-9999?"}
        )
        assert fake_res.status_code == 200
        fake_data = fake_res.json()
        assert "could not find" in fake_data["reply"].lower() or "SG-9999" in fake_data["reply"]
