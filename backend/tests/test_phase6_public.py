import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_public_stats(async_client: AsyncClient):
    response = await async_client.get("/api/v1/public/stats")
    assert response.status_code == 200
    data = response.json()
    assert "active_incidents" in data
    assert "resolved_today" in data
    assert "resources_available" in data
    assert "demo_mode" in data
    assert data["demo_mode"] is True
    assert "updated_at" in data
    assert response.headers.get("cache-control") == "public, max-age=30"


@pytest.mark.asyncio
async def test_public_map_geojson_and_fuzzing(async_client: AsyncClient):
    response = await async_client.get("/api/v1/public/map")
    assert response.status_code == 200
    data = response.json()
    assert data["type"] == "FeatureCollection"
    assert "features" in data
    assert isinstance(data["features"], list)

    for feat in data["features"]:
        assert feat["type"] == "Feature"
        assert feat["geometry"]["type"] == "Point"
        lon, lat = feat["geometry"]["coordinates"]

        # Fuzzing check: at most 3 decimal places
        lat_parts = str(lat).split(".")
        lon_parts = str(lon).split(".")
        if len(lat_parts) > 1:
            assert len(lat_parts[1]) <= 3
        if len(lon_parts) > 1:
            assert len(lon_parts[1]) <= 3

        # Zero sensitive citizen PII in properties
        props = feat["properties"]
        assert "citizen_name" not in props
        assert "phone" not in props
        assert "description" not in props
        assert "crisis_type" in props
        assert "district" in props
        assert "severity_label" in props


@pytest.mark.asyncio
async def test_public_alerts(async_client: AsyncClient):
    response = await async_client.get("/api/v1/public/alerts?limit=5")
    assert response.status_code == 200
    alerts = response.json()
    assert isinstance(alerts, list)
    if len(alerts) > 0:
        alert = alerts[0]
        assert "title" in alert
        assert "level" in alert
        assert "body" in alert


@pytest.mark.asyncio
async def test_public_safety_tips(async_client: AsyncClient):
    response = await async_client.get("/api/v1/public/safety-tips")
    assert response.status_code == 200
    tips = response.json()
    assert isinstance(tips, list)
    if len(tips) > 0:
        tip = tips[0]
        assert "text_en" in tip
        assert "text_ne" in tip
        assert "hazard" in tip


@pytest.mark.asyncio
async def test_public_emergency_contacts(async_client: AsyncClient):
    response = await async_client.get("/api/v1/public/emergency-contacts")
    assert response.status_code == 200
    contacts = response.json()
    assert isinstance(contacts, list)
    numbers = [c["number"] for c in contacts]
    # Verify core emergency numbers exist in seed data
    assert "100" in numbers
    assert "101" in numbers
    assert "102" in numbers


@pytest.mark.asyncio
async def test_public_contact_submission(async_client: AsyncClient):
    payload = {
        "name": "Sita Sharma",
        "email": "sita.sharma@example.com",
        "message": "We would like to coordinate local emergency flood kits in Morang district.",
    }
    response = await async_client.post("/api/v1/public/contact", json=payload)
    assert response.status_code == 201
    assert "message" in response.json()


@pytest.mark.asyncio
async def test_public_contact_honeypot(async_client: AsyncClient):
    # Spambot fills the hidden honeypot website_url field
    payload = {
        "name": "Bot Spammer",
        "email": "bot@spam.com",
        "message": "Buy cheap pharmaceutical products now!",
        "website_url": "http://spam-link.example.com",
    }
    response = await async_client.post("/api/v1/public/contact", json=payload)
    # Returns 200/201 with success message to silently discard bot spam
    assert response.status_code in [200, 201]
    assert "Thank you" in response.json().get("message", "")
