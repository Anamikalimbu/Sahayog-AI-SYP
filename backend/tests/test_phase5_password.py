import uuid
import pytest
from httpx import AsyncClient
from sqlalchemy import select

from app.core.permissions import ApprovalStatus, Role
from app.core.security import hash_password
from app.models.token import PasswordResetToken, Invitation, RefreshToken
from app.models.user import User


@pytest.fixture
async def test_users(test_db):
    """Create isolated test user accounts for password and profile testing."""
    run_id = uuid.uuid4().hex[:8]
    email = f"pass.test.{run_id}@sahayog.test"
    admin_email = f"pass.admin.{run_id}@sahayog.test"

    user = User(
        email=email,
        full_name="Password Test User",
        password_hash=hash_password("OriginalPassword123!"),
        role=Role.CITIZEN,
        approval_status=ApprovalStatus.NOT_REQUIRED,
        is_active=True,
    )
    admin = User(
        email=admin_email,
        full_name="Admin Inviter",
        password_hash=hash_password("AdminPass123!"),
        role=Role.ADMIN,
        approval_status=ApprovalStatus.NOT_REQUIRED,
        is_active=True,
    )
    test_db.add(user)
    test_db.add(admin)
    await test_db.commit()

    return {"user": user, "admin": admin}


@pytest.mark.asyncio
async def test_forgot_password_anti_enumeration(async_client: AsyncClient, test_users):
    """
    POST /api/v1/auth/forgot-password:
    Must return identical message for both existing and non-existing emails.
    """
    user = test_users["user"]

    # 1. Existing user
    res_exist = await async_client.post(
        "/api/v1/auth/forgot-password",
        json={"email": user.email},
    )
    assert res_exist.status_code == 200
    data_exist = res_exist.json()
    assert "If this email is registered" in data_exist["message"]
    assert "reset_url" in data_exist

    # 2. Non-existent user
    res_nonexist = await async_client.post(
        "/api/v1/auth/forgot-password",
        json={"email": f"nonexistent.{uuid.uuid4().hex[:6]}@example.com"},
    )
    assert res_nonexist.status_code == 200
    data_nonexist = res_nonexist.json()
    assert data_nonexist["message"] == data_exist["message"]
    assert data_nonexist["reset_url"] is None


@pytest.mark.asyncio
async def test_reset_password_workflow_and_session_invalidation(async_client: AsyncClient, test_users, test_db):
    """
    Password reset with one-time token:
    - Validates token
    - Updates password hash
    - Revokes all active refresh tokens and increments token_version
    - Subsequent use of same token is rejected
    """
    user = test_users["user"]

    # Request reset link
    res_forgot = await async_client.post(
        "/api/v1/auth/forgot-password",
        json={"email": user.email},
    )
    assert res_forgot.status_code == 200
    reset_url = res_forgot.json()["reset_url"]
    raw_token = reset_url.split("token=")[1]

    # Log in first to create an active session
    res_login = await async_client.post(
        "/api/v1/auth/login",
        json={"email": user.email, "password": "OriginalPassword123!"},
    )
    assert res_login.status_code == 200
    old_cookies = res_login.cookies

    # Test reset password with mismatch
    res_mismatch = await async_client.post(
        "/api/v1/auth/reset-password",
        json={
            "token": raw_token,
            "new_password": "NewSecurePassword2026!",
            "confirm_password": "DifferentPassword2026!",
        },
    )
    assert res_mismatch.status_code == 422

    # Test reset password with policy violation
    res_weak = await async_client.post(
        "/api/v1/auth/reset-password",
        json={
            "token": raw_token,
            "new_password": "short",
            "confirm_password": "short",
        },
    )
    assert res_weak.status_code == 422

    # Successfully reset password
    res_reset = await async_client.post(
        "/api/v1/auth/reset-password",
        json={
            "token": raw_token,
            "new_password": "BrandNewPassword2026!Safe",
            "confirm_password": "BrandNewPassword2026!Safe",
        },
    )
    assert res_reset.status_code == 200
    assert "Password reset successfully" in res_reset.json()["message"]

    # Verify old session was invalidated
    res_old_session = await async_client.get("/api/v1/auth/me", cookies=old_cookies)
    assert res_old_session.status_code == 401

    # Verify user can log in with new password
    res_new_login = await async_client.post(
        "/api/v1/auth/login",
        json={"email": user.email, "password": "BrandNewPassword2026!Safe"},
    )
    assert res_new_login.status_code == 200

    # Verify token cannot be reused
    res_reuse = await async_client.post(
        "/api/v1/auth/reset-password",
        json={
            "token": raw_token,
            "new_password": "AnotherPassword2026!Safe",
            "confirm_password": "AnotherPassword2026!Safe",
        },
    )
    assert res_reuse.status_code == 400
    assert res_reuse.json()["error"]["code"] == "token_invalid"


@pytest.mark.asyncio
async def test_change_password_while_authenticated(async_client: AsyncClient, test_users):
    """
    Authenticated change-password endpoint:
    - Rejects incorrect current password
    - Rejects same password as current
    - Updates password on valid credentials
    """
    user = test_users["user"]

    # Log in
    res_login = await async_client.post(
        "/api/v1/auth/login",
        json={"email": user.email, "password": "OriginalPassword123!"},
    )
    assert res_login.status_code == 200
    cookies = res_login.cookies
    csrf_token = cookies.get("csrf_token")
    headers = {"X-CSRF-Token": csrf_token}

    # Wrong current password
    res_wrong = await async_client.post(
        "/api/v1/auth/change-password",
        json={
            "current_password": "WrongCurrentPassword123!",
            "new_password": "NewPassword2026!Safe",
            "confirm_password": "NewPassword2026!Safe",
        },
        cookies=cookies,
        headers=headers,
    )
    assert res_wrong.status_code == 400
    assert res_wrong.json()["error"]["code"] == "invalid_current_password"

    # Same password
    res_same = await async_client.post(
        "/api/v1/auth/change-password",
        json={
            "current_password": "OriginalPassword123!",
            "new_password": "OriginalPassword123!",
            "confirm_password": "OriginalPassword123!",
        },
        cookies=cookies,
        headers=headers,
    )
    assert res_same.status_code == 400
    assert res_same.json()["error"]["code"] == "same_password"

    # Successful password change
    res_ok = await async_client.post(
        "/api/v1/auth/change-password",
        json={
            "current_password": "OriginalPassword123!",
            "new_password": "UpdatedPassword2026!Safe",
            "confirm_password": "UpdatedPassword2026!Safe",
        },
        cookies=cookies,
        headers=headers,
    )
    assert res_ok.status_code == 200
    assert "Password changed successfully" in res_ok.json()["message"]


@pytest.mark.asyncio
async def test_accept_invitation_workflow(async_client: AsyncClient, test_users, test_db):
    """
    Admin invites user -> User accepts invitation and sets password -> User logs in.
    """
    admin = test_users["admin"]

    # Log in as admin
    res_admin_login = await async_client.post(
        "/api/v1/auth/login",
        json={"email": admin.email, "password": "AdminPass123!"},
    )
    assert res_admin_login.status_code == 200
    admin_cookies = res_admin_login.cookies

    # Send invitation
    new_user_email = f"invited.coord.{uuid.uuid4().hex[:6]}@agency.gov.np"
    res_invite = await async_client.post(
        "/api/v1/users",
        json={
            "full_name": "Koshi Coordinator",
            "email": new_user_email,
            "role": "coordinator",
        },
        cookies=admin_cookies,
    )
    assert res_invite.status_code == 201
    invite_url = res_invite.json()["invite_url"]
    raw_token = invite_url.split("token=")[1]

    # User accepts invite
    res_accept = await async_client.post(
        "/api/v1/auth/accept-invite",
        json={
            "token": raw_token,
            "password": "CoordinatorPass2026!Safe",
            "confirm_password": "CoordinatorPass2026!Safe",
            "full_name": "Koshi Coordinator Verified",
        },
    )
    assert res_accept.status_code == 200
    assert res_accept.json()["role"] == "coordinator"

    # Log in with newly created account
    res_login_invited = await async_client.post(
        "/api/v1/auth/login",
        json={"email": new_user_email, "password": "CoordinatorPass2026!Safe"},
    )
    assert res_login_invited.status_code == 200
    assert res_login_invited.json()["user"]["role"] == "coordinator"

    # Cannot reuse invitation token
    res_reuse = await async_client.post(
        "/api/v1/auth/accept-invite",
        json={
            "token": raw_token,
            "password": "AnotherPass2026!Safe",
            "confirm_password": "AnotherPass2026!Safe",
        },
    )
    assert res_reuse.status_code == 400
    assert res_reuse.json()["error"]["code"] == "token_invalid"


@pytest.mark.asyncio
async def test_update_profile_and_sessions_inspection(async_client: AsyncClient, test_users):
    """
    Authenticated user can update profile (name, phone, language) and inspect active sessions.
    """
    user = test_users["user"]

    res_login = await async_client.post(
        "/api/v1/auth/login",
        json={"email": user.email, "password": "OriginalPassword123!"},
    )
    assert res_login.status_code == 200
    cookies = res_login.cookies
    csrf_token = cookies.get("csrf_token")
    headers = {"X-CSRF-Token": csrf_token}

    # Update profile
    res_prof = await async_client.patch(
        "/api/v1/auth/profile",
        json={
            "full_name": "Updated Name",
            "phone": "+977-9801234567",
            "preferred_language": "ne",
        },
        cookies=cookies,
        headers=headers,
    )
    assert res_prof.status_code == 200
    data = res_prof.json()
    assert data["full_name"] == "Updated Name"
    assert data["phone"] == "+977-9801234567"
    assert data["preferred_language"] == "ne"

    # Inspect sessions
    res_sess = await async_client.get("/api/v1/auth/sessions", cookies=cookies)
    assert res_sess.status_code == 200
    sessions = res_sess.json()
    assert len(sessions) >= 1
    assert any(s["is_current"] for s in sessions)
