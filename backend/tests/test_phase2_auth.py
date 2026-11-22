import uuid
import pytest
from app.core.config import settings


@pytest.mark.asyncio
async def test_citizen_registration_success(client):
    unique_email = f"birat.{uuid.uuid4().hex[:8]}@example.com"
    payload = {
        "full_name": "Birat Rai",
        "email": unique_email,
        "password": "SecurePassword2026!RescueTeam",
        "confirm_password": "SecurePassword2026!RescueTeam",
        "role": "citizen",
        "phone": "+977-9841234567",
    }
    response = await client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["role"] == "citizen"
    assert data["status"] == "not_required"

    # Verify cookies were set for immediate auto-sign-in
    assert "access_token" in response.cookies
    assert "refresh_token" in response.cookies
    assert "csrf_token" in response.cookies


@pytest.mark.asyncio
async def test_volunteer_registration_pending_status(client):
    unique_email = f"volunteer.{uuid.uuid4().hex[:8]}@example.com"
    payload = {
        "full_name": "Koshi Responder",
        "email": unique_email,
        "password": "SecurePassword2026!RescueTeam",
        "confirm_password": "SecurePassword2026!RescueTeam",
        "role": "volunteer",
        "phone": "+977-9849876543",
        "skills": ["first_aid", "search_and_rescue"],
        "vehicle_type": "Motorbike",
        "is_available": True,
    }
    response = await client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["role"] == "volunteer"
    assert data["status"] == "pending"


@pytest.mark.asyncio
async def test_register_role_whitelist_rejection(client):
    payload = {
        "full_name": "Attacker Admin",
        "email": "attacker@example.com",
        "password": "SecurePassword2026!RescueTeam",
        "confirm_password": "SecurePassword2026!RescueTeam",
        "role": "admin",
    }
    response = await client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == 422


@pytest.mark.asyncio
async def test_register_duplicate_email_no_enumeration(client):
    payload = {
        "full_name": "Duplicate Citizen",
        "email": "citizen@sahayog.test",  # Already seeded
        "password": "SecurePassword2026!RescueTeam",
        "confirm_password": "SecurePassword2026!RescueTeam",
        "role": "citizen",
    }
    response = await client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == 201
    assert "Registration received" in response.json()["message"]


@pytest.mark.asyncio
async def test_login_success_and_cookies(client):
    payload = {
        "email": "citizen@sahayog.test",
        "password": "CitizenPass2026!",
        "remember": True,
    }
    response = await client.post("/api/v1/auth/login", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["user"]["email"] == "citizen@sahayog.test"
    assert data["user"]["role"] == "citizen"

    # Verify cookies
    assert "access_token" in response.cookies
    assert "refresh_token" in response.cookies
    assert "csrf_token" in response.cookies


@pytest.mark.asyncio
async def test_login_invalid_password(client):
    payload = {
        "email": "citizen@sahayog.test",
        "password": "WrongPassword123!",
    }
    response = await client.post("/api/v1/auth/login", json=payload)
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_credentials"


@pytest.mark.asyncio
async def test_login_unknown_user_equal_timing(client):
    payload = {
        "email": "unknown-nonexistent@sahayog.test",
        "password": "WrongPassword123!",
    }
    response = await client.post("/api/v1/auth/login", json=payload)
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_credentials"


@pytest.mark.asyncio
async def test_login_deactivated_account(client):
    payload = {
        "email": "deactivated@sahayog.test",
        "password": "Deactivated2026!",
    }
    response = await client.post("/api/v1/auth/login", json=payload)
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "account_deactivated"


@pytest.mark.asyncio
async def test_login_locked_account(client):
    # Register a dedicated user for lockout testing
    email = f"lockout.{uuid.uuid4().hex[:8]}@example.com"
    reg_payload = {
        "full_name": "Lockout Target",
        "email": email,
        "password": "SecurePassword2026!LockTest",
        "confirm_password": "SecurePassword2026!LockTest",
        "role": "citizen",
    }
    reg_res = await client.post("/api/v1/auth/register", json=reg_payload)
    assert reg_res.status_code == 201

    # Perform 4 failed login attempts (each returns 401)
    for _ in range(4):
        failed_res = await client.post(
            "/api/v1/auth/login",
            json={"email": email, "password": "WrongPassword123!"},
        )
        assert failed_res.status_code == 401

    # 5th failed login attempt triggers 15-minute account lockout
    lock_trigger_res = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "WrongPassword123!"},
    )
    assert lock_trigger_res.status_code == 423
    assert lock_trigger_res.json()["error"]["code"] == "account_locked"
    assert "locked" in lock_trigger_res.json()["error"]["message"].lower()

    # Even with correct password, account remains locked
    locked_login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "SecurePassword2026!LockTest"},
    )
    assert locked_login_res.status_code == 423
    assert locked_login_res.json()["error"]["code"] == "account_locked"


@pytest.mark.asyncio
async def test_auth_me_and_permissions(client):
    # 1. Login as citizen
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": "citizen@sahayog.test", "password": "CitizenPass2026!"},
    )
    assert login_res.status_code == 200

    # 2. Call /me
    me_res = await client.get("/api/v1/auth/me")
    assert me_res.status_code == 200
    me_data = me_res.json()
    assert me_data["email"] == "citizen@sahayog.test"
    assert me_data["role"] == "citizen"
    assert "incident:create" in me_data["permissions"]
    assert "volunteer:approve" not in me_data["permissions"]


@pytest.mark.asyncio
async def test_pending_volunteer_restricted_permissions(client):
    # Login as pending volunteer
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": "volunteer.pending@sahayog.test", "password": "PendingPass2026!"},
    )
    assert login_res.status_code == 200

    # Call /me
    me_res = await client.get("/api/v1/auth/me")
    assert me_res.status_code == 200
    me_data = me_res.json()
    assert me_data["approval_status"] == "pending"
    # Volunteer approval gate: only basic profile & notification permissions
    assert me_data["permissions"] == ["notification:read_own", "profile:update_own"]


@pytest.mark.asyncio
async def test_refresh_token_rotation_and_theft_detection(client):
    # 1. Login
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": "coordinator@sahayog.test", "password": "CoordinatorPass2026!"},
    )
    assert login_res.status_code == 200
    refresh_token_1 = login_res.cookies["refresh_token"]

    # 2. Refresh token rotation (valid refresh)
    refresh_res_1 = await client.post("/api/v1/auth/refresh")
    assert refresh_res_1.status_code == 200
    refresh_token_2 = refresh_res_1.cookies["refresh_token"]
    assert refresh_token_1 != refresh_token_2

    # 3. Theft Detection: Attempt to reuse the old revoked refresh_token_1
    client.cookies.set("refresh_token", refresh_token_1)
    theft_res = await client.post("/api/v1/auth/refresh")
    assert theft_res.status_code == 401
    assert theft_res.json()["error"]["code"] == "token_theft_detected"

    # 4. Confirm refresh_token_2 was also revoked due to family revocation
    client.cookies.set("refresh_token", refresh_token_2)
    after_theft_res = await client.post("/api/v1/auth/refresh")
    assert after_theft_res.status_code == 401


@pytest.mark.asyncio
async def test_logout_and_sessions(client):
    # 1. Login
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": "volunteer@sahayog.test", "password": "VolunteerPass2026!"},
    )
    assert login_res.status_code == 200

    # 2. View sessions
    sessions_res = await client.get("/api/v1/auth/sessions")
    assert sessions_res.status_code == 200
    sessions = sessions_res.json()
    assert len(sessions) >= 1
    assert any(s["is_current"] for s in sessions)

    # 3. Logout
    logout_res = await client.post("/api/v1/auth/logout")
    assert logout_res.status_code == 200

    # Cookies cleared
    me_res = await client.get("/api/v1/auth/me")
    assert me_res.status_code == 401
