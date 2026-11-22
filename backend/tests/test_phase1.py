import pytest
from app.core.permissions import Role, ApprovalStatus, Permission, get_effective_permissions, ROLE_PERMISSIONS
from app.core.security import (
    hash_password,
    verify_password,
    validate_password_policy,
    create_access_token,
    decode_access_token,
    verify_csrf_token,
)
from app.services.audit import sanitize_metadata


@pytest.mark.asyncio
async def test_health_check(client):
    response = await client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "sahayog-api"


@pytest.mark.asyncio
async def test_public_stats(client):
    response = await client.get("/api/v1/public/stats")
    assert response.status_code == 200
    data = response.json()
    assert "active_incidents" in data
    assert "resolved_today" in data
    assert "resources_available" in data
    assert data["demo_mode"] is True
    assert data["active_incidents"] > 0


@pytest.mark.asyncio
async def test_public_map_geojson_anonymisation(client):
    response = await client.get("/api/v1/public/map")
    assert response.status_code == 200
    data = response.json()
    assert data["type"] == "FeatureCollection"
    assert len(data["features"]) > 0

    first_feat = data["features"][0]
    assert first_feat["type"] == "Feature"
    assert "coordinates" in first_feat["geometry"]
    coords = first_feat["geometry"]["coordinates"]
    assert len(coords) == 2  # [lon, lat]

    # Verify no personal data is exposed in properties
    props = first_feat["properties"]
    assert "crisis_type" in props
    assert "district" in props
    assert "severity_label" in props
    assert "reporter" not in props
    assert "phone" not in props
    assert "name" not in props
    assert "email" not in props


@pytest.mark.asyncio
async def test_public_emergency_contacts(client):
    response = await client.get("/api/v1/public/emergency-contacts")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 3
    numbers = [c["number"] for c in data]
    assert "100" in numbers  # Police
    assert "101" in numbers  # Fire
    assert "102" in numbers  # Ambulance


@pytest.mark.asyncio
async def test_public_safety_tips_bilingual(client):
    response = await client.get("/api/v1/public/safety-tips")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 10
    first_tip = data[0]
    assert "text_en" in first_tip
    assert "text_ne" in first_tip
    assert len(first_tip["text_ne"]) > 5  # Authentic Devanagari


@pytest.mark.asyncio
async def test_public_contact_submission_and_honeypot(client):
    # 1. Successful submission
    payload = {
        "name": "Ram Bahadur",
        "email": "ram@example.com",
        "message": "Testing public contact message dispatch in Sahayog AI.",
    }
    response = await client.post("/api/v1/public/contact", json=payload)
    assert response.status_code == 201
    assert "received" in response.json()["message"]

    # 2. Honeypot check (bot submission silently succeeds without storing)
    bot_payload = {
        **payload,
        "website_url": "http://spam-bot.xyz",
    }
    bot_response = await client.post("/api/v1/public/contact", json=bot_payload)
    assert bot_response.status_code == 201


def test_password_policy():
    # Min length
    assert validate_password_policy("short") is not None
    # Contains email
    assert validate_password_policy("mysecretbikash123!", email="bikash@gmail.com") is not None
    # Contains name
    assert validate_password_policy("mysecretramesh123!", name="Ramesh Thapa") is not None
    # Common password
    assert validate_password_policy("password12345") is not None
    # Valid strong password
    assert validate_password_policy("SahayogCrisis2026!Rescue") is None


def test_argon2id_hashing():
    pwd = "NepalEmergencyCoordination2026!"
    hashed = hash_password(pwd)
    assert hashed.startswith("$argon2id$")
    valid, needs_rehash = verify_password(pwd, hashed)
    assert valid is True
    assert needs_rehash is False
    wrong, _ = verify_password("WrongPassword123!", hashed)
    assert wrong is False


def test_jwt_tokens():
    user_id = "2eba19e6-21dc-4d16-b483-ee7fad216943"
    token = create_access_token(user_id=user_id, role="citizen", token_version=1)
    payload = decode_access_token(token)
    assert payload["sub"] == user_id
    assert payload["role"] == "citizen"
    assert payload["token_version"] == 1
    assert payload["type"] == "access"


def test_csrf_protection():
    assert verify_csrf_token("token-abc-123", "token-abc-123") is True
    assert verify_csrf_token("token-abc-123", "token-wrong") is False
    assert verify_csrf_token("", "token") is False


def test_audit_sanitization():
    meta = {
        "user_id": "123",
        "email": "test@sahayog.test",
        "password": "SuperSecretPassword123!",
        "token": "secret-jwt-token",
        "nested": {
            "refresh_token": "secret-refresh-token",
            "safe_data": "value",
        },
    }
    clean = sanitize_metadata(meta)
    assert clean["password"] == "[REDACTED]"
    assert clean["token"] == "[REDACTED]"
    assert clean["nested"]["refresh_token"] == "[REDACTED]"
    assert clean["nested"]["safe_data"] == "value"


def test_rbac_matrix_consistency():
    # Citizen permissions
    citizen_perms = get_effective_permissions(Role.CITIZEN)
    assert Permission.INCIDENT_CREATE.value in citizen_perms
    assert Permission.INCIDENT_READ_ALL.value not in citizen_perms
    assert Permission.VOLUNTEER_APPROVE.value not in citizen_perms

    # Unapproved volunteer gets restricted permissions
    pending_vol_perms = get_effective_permissions(Role.VOLUNTEER, ApprovalStatus.PENDING)
    assert Permission.TASK_READ_OWN.value not in pending_vol_perms
    assert Permission.PROFILE_UPDATE_OWN.value in pending_vol_perms

    # Approved volunteer gets task permissions
    approved_vol_perms = get_effective_permissions(Role.VOLUNTEER, ApprovalStatus.APPROVED)
    assert Permission.TASK_READ_OWN.value in approved_vol_perms
    assert Permission.TASK_ACCEPT.value in approved_vol_perms

    # Admin has management permissions
    admin_perms = get_effective_permissions(Role.ADMIN)
    assert Permission.VOLUNTEER_APPROVE.value in admin_perms
    assert Permission.USER_READ.value in admin_perms
    assert Permission.SETTINGS_MANAGE.value in admin_perms
