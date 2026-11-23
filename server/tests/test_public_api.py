import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app


@pytest.mark.asyncio
async def test_public_stats_endpoint(client: AsyncClient):
    res = await client.get("/api/v1/public/stats")
    assert res.status_code == 200
    assert "public, max-age=30" in res.headers.get("Cache-Control", "")
    data = res.json()
    assert "active_incidents" in data
    assert "resolved_today" in data
    assert "resources_available" in data
    assert "updated_at" in data
    assert data["demo_mode"] is True


@pytest.mark.asyncio
async def test_public_map_anonymization_and_snapping(client: AsyncClient):
    res = await client.get("/api/v1/public/map")
    assert res.status_code == 200
    assert "public, max-age=30" in res.headers.get("Cache-Control", "")
    data = res.json()
    assert data["type"] == "FeatureCollection"
    assert len(data["features"]) > 0

    for feature in data["features"]:
        assert feature["type"] == "Feature"
        coords = feature["geometry"]["coordinates"]
        assert len(coords) == 2
        lon, lat = coords[0], coords[1]
        
        # Verify coordinates are in Nepal's bounding box (~26-31N, ~80-89E)
        assert 25.0 <= lat <= 31.0
        assert 79.0 <= lon <= 89.0

        # Verify snapping: coordinate modulo 0.005 should be very close to 0 (within float tolerance)
        rem_lat = round(lat * 1000) % 5
        rem_lon = round(lon * 1000) % 5
        assert rem_lat == 0 or rem_lat == 5 or abs(round(lat / 0.005) * 0.005 - lat) < 0.0001
        
        # Verify NO personal data in properties
        props = feature["properties"]
        assert "reporter" not in props
        assert "contact_phone" not in props
        assert "raw_text" not in props
        assert "title" not in props
        assert "id" in props
        assert "crisis_type" in props
        assert "district" in props
        assert "severity_label" in props


@pytest.mark.asyncio
async def test_public_alerts_endpoint(client: AsyncClient):
    res = await client.get("/api/v1/public/alerts")
    assert res.status_code == 200
    alerts = res.json()
    assert len(alerts) >= 1
    first = alerts[0]
    assert first["level"] in ["info", "warning", "critical"]
    assert "title" in first
    assert "body" in first

    # Filter by district
    filtered_res = await client.get("/api/v1/public/alerts?district=Sunsari")
    assert filtered_res.status_code == 200
    filtered_alerts = filtered_res.json()
    assert all("Sunsari" in (a["district"] or "") for a in filtered_alerts)


@pytest.mark.asyncio
async def test_public_safety_tips_endpoint(client: AsyncClient):
    res = await client.get("/api/v1/public/safety-tips")
    assert res.status_code == 200
    tips = res.json()
    assert len(tips) >= 3
    for tip in tips:
        assert tip["hazard"] in ["flood", "landslide", "earthquake", "fire"]
        assert len(tip["text_en"]) > 5
        assert len(tip["text_ne"]) > 5

    # Filter hazard
    flood_res = await client.get("/api/v1/public/safety-tips?hazard=flood")
    assert flood_res.status_code == 200
    for tip in flood_res.json():
        assert tip["hazard"] == "flood"


@pytest.mark.asyncio
async def test_public_emergency_contacts_endpoint(client: AsyncClient):
    res = await client.get("/api/v1/public/emergency-contacts")
    assert res.status_code == 200
    contacts = res.json()
    assert len(contacts) >= 3
    numbers = [c["number"] for c in contacts]
    assert "100" in numbers  # Nepal Police
    assert "101" in numbers  # Fire Brigade
    assert "102" in numbers  # Ambulance


@pytest.mark.asyncio
async def test_public_contact_submission_and_honeypot(client: AsyncClient):
    # Valid submission
    valid_payload = {
        "name": "Anamika Limbu",
        "email": "anamika.contact@example.com",
        "message": "We have an emergency medical staging center in Biratnagar.",
    }
    res = await client.post("/api/v1/public/contact", json=valid_payload)
    assert res.status_code == 201
    assert res.json()["success"] is True

    # Honeypot trap: bots filling honeypot gets 201 silently
    bot_payload = {
        "name": "Bot Spammer",
        "email": "bot@spam.com",
        "message": "Buy cheap viagra now",
        "honeypot": "iamabot123"
    }
    bot_res = await client.post("/api/v1/public/contact", json=bot_payload)
    assert bot_res.status_code == 201
    assert bot_res.json()["success"] is True

    # Invalid email validation
    bad_payload = {
        "name": "Test",
        "email": "not-an-email",
        "message": "Hi"
    }
    bad_res = await client.post("/api/v1/public/contact", json=bad_payload)
    assert bad_res.status_code == 422
