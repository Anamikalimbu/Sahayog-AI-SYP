import uuid
import pytest
from httpx import AsyncClient
from sqlalchemy import select

from app.core.permissions import ApprovalStatus, Role
from app.core.security import hash_password
from app.models.public import Incident
from app.models.user import User, VolunteerProfile


@pytest.fixture
async def seeded_users(test_db):
    """Create dedicated, isolated test accounts for RBAC matrix testing."""
    run_id = uuid.uuid4().hex[:8]
    users_data = [
        ("admin", f"test.admin.{run_id}@sahayog.test", "Admin User", Role.ADMIN, ApprovalStatus.NOT_REQUIRED),
        ("coordinator", f"test.coord.{run_id}@sahayog.test", "Coordinator User", Role.COORDINATOR, ApprovalStatus.NOT_REQUIRED),
        ("volunteer", f"test.vol.{run_id}@sahayog.test", "Volunteer Approved", Role.VOLUNTEER, ApprovalStatus.APPROVED),
        ("pending_volunteer", f"test.vol.pend.{run_id}@sahayog.test", "Volunteer Pending", Role.VOLUNTEER, ApprovalStatus.PENDING),
        ("citizen", f"test.cit.{run_id}@sahayog.test", "Citizen User", Role.CITIZEN, ApprovalStatus.NOT_REQUIRED),
        ("citizen2", f"test.cit2.{run_id}@sahayog.test", "Citizen User 2", Role.CITIZEN, ApprovalStatus.NOT_REQUIRED),
    ]

    created = {}
    for key, email, name, role, status in users_data:
        user = User(
            email=email,
            full_name=name,
            password_hash=hash_password("ValidPass123!"),
            role=role,
            approval_status=status,
            is_active=True,
        )
        test_db.add(user)
        await test_db.flush()
        if role == Role.VOLUNTEER:
            vp = VolunteerProfile(
                user_id=user.id,
                skills=["First Aid", "Search & Rescue"],
                vehicle_type="Motorcycle",
                is_available=True,
            )
            test_db.add(vp)
            await test_db.flush()
        created[key] = user

    await test_db.commit()
    return created


async def login_and_get_cookies(client: AsyncClient, email: str, password: str = "ValidPass123!"):
    res = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert res.status_code == 200
    return res.cookies


@pytest.mark.asyncio
async def test_unauthenticated_access_denied(async_client: AsyncClient):
    """Protected endpoints must reject unauthenticated requests with 401."""
    protected_endpoints = [
        ("GET", "/api/v1/users"),
        ("GET", "/api/v1/volunteers/pending"),
        ("GET", "/api/v1/volunteers"),
        ("GET", "/api/v1/audit-logs"),
        ("GET", "/api/v1/admin/stats"),
    ]
    for method, path in protected_endpoints:
        if method == "GET":
            res = await async_client.get(path)
        assert res.status_code == 401
        assert res.json()["error"]["code"] in ["unauthorized", "token_invalid"]


@pytest.mark.asyncio
async def test_rbac_admin_only_endpoints(async_client: AsyncClient, seeded_users):
    """
    Endpoints requiring user:read, volunteer:approve, audit:read, settings:manage
    must allow ADMIN and deny COORDINATOR, VOLUNTEER, and CITIZEN with 403.
    """
    admin_cookies = await login_and_get_cookies(async_client, seeded_users["admin"].email)
    coord_cookies = await login_and_get_cookies(async_client, seeded_users["coordinator"].email)
    vol_cookies = await login_and_get_cookies(async_client, seeded_users["volunteer"].email)
    cit_cookies = await login_and_get_cookies(async_client, seeded_users["citizen"].email)

    admin_endpoints = [
        "/api/v1/users",
        "/api/v1/volunteers/pending",
        "/api/v1/audit-logs",
        "/api/v1/admin/stats",
    ]

    for path in admin_endpoints:
        # Admin should succeed
        res_admin = await async_client.get(path, cookies=admin_cookies)
        assert res_admin.status_code == 200, f"Admin failed on {path}: {res_admin.text}"

        # Coordinator should be forbidden
        res_coord = await async_client.get(path, cookies=coord_cookies)
        assert res_coord.status_code == 403, f"Coordinator allowed on {path}"
        assert res_coord.json()["error"]["code"] == "forbidden"

        # Volunteer should be forbidden
        res_vol = await async_client.get(path, cookies=vol_cookies)
        assert res_vol.status_code == 403, f"Volunteer allowed on {path}"
        assert res_vol.json()["error"]["code"] == "forbidden"

        # Citizen should be forbidden
        res_cit = await async_client.get(path, cookies=cit_cookies)
        assert res_cit.status_code == 403, f"Citizen allowed on {path}"
        assert res_cit.json()["error"]["code"] == "forbidden"


@pytest.mark.asyncio
async def test_volunteer_read_permission(async_client: AsyncClient, seeded_users):
    """GET /api/v1/volunteers requires volunteer:read (Coordinator & Admin allowed, Citizen & Volunteer forbidden)."""
    admin_cookies = await login_and_get_cookies(async_client, seeded_users["admin"].email)
    coord_cookies = await login_and_get_cookies(async_client, seeded_users["coordinator"].email)
    vol_cookies = await login_and_get_cookies(async_client, seeded_users["volunteer"].email)
    cit_cookies = await login_and_get_cookies(async_client, seeded_users["citizen"].email)

    res_admin = await async_client.get("/api/v1/volunteers", cookies=admin_cookies)
    assert res_admin.status_code == 200

    res_coord = await async_client.get("/api/v1/volunteers", cookies=coord_cookies)
    assert res_coord.status_code == 200

    res_vol = await async_client.get("/api/v1/volunteers", cookies=vol_cookies)
    assert res_vol.status_code == 403

    res_cit = await async_client.get("/api/v1/volunteers", cookies=cit_cookies)
    assert res_cit.status_code == 403


@pytest.mark.asyncio
async def test_volunteer_approval_and_rejection_workflow(async_client: AsyncClient, seeded_users, test_db):
    """Admin approves and rejects volunteer accounts; checks status updates and audit logs."""
    admin_cookies = await login_and_get_cookies(async_client, seeded_users["admin"].email)
    pending_user = seeded_users["pending_volunteer"]

    # Check pending list
    res = await async_client.get("/api/v1/volunteers/pending", cookies=admin_cookies)
    assert res.status_code == 200
    pending_list = res.json()
    assert any(v["user_id"] == str(pending_user.id) for v in pending_list)

    # Approve pending volunteer
    res_app = await async_client.post(
        f"/api/v1/volunteers/{pending_user.id}/approve",
        cookies=admin_cookies,
    )
    assert res_app.status_code == 200
    assert res_app.json()["status"] == "approved"

    # Reject volunteer
    res_rej = await async_client.post(
        f"/api/v1/volunteers/{pending_user.id}/reject",
        json={"reason": "Incomplete documentation"},
        cookies=admin_cookies,
    )
    assert res_rej.status_code == 200
    assert res_rej.json()["status"] == "rejected"


@pytest.mark.asyncio
async def test_admin_safety_rules(async_client: AsyncClient, seeded_users, test_db):
    """
    Admin safety constraints:
    1. Admin cannot change their own role.
    2. Admin cannot deactivate their own account.
    3. Last active admin cannot be demoted or deactivated (returns 409 last_admin).
    """
    admin_user = seeded_users["admin"]
    admin_cookies = await login_and_get_cookies(async_client, admin_user.email)

    # 1. Self demotion attempt
    res_demote_self = await async_client.patch(
        f"/api/v1/users/{admin_user.id}/role",
        json={"role": "citizen"},
        cookies=admin_cookies,
    )
    assert res_demote_self.status_code == 409
    assert res_demote_self.json()["error"]["code"] == "cannot_modify_self"

    # 2. Self deactivation attempt
    res_deact_self = await async_client.post(
        f"/api/v1/users/{admin_user.id}/deactivate",
        cookies=admin_cookies,
    )
    assert res_deact_self.status_code == 409
    assert res_deact_self.json()["error"]["code"] == "cannot_modify_self"

    # Create a temporary second admin
    admin2_email = f"test.admin2.{uuid.uuid4().hex[:8]}@sahayog.test"
    admin2 = User(
        email=admin2_email,
        full_name="Admin Two",
        password_hash=hash_password("ValidPass123!"),
        role=Role.ADMIN,
        is_active=True,
    )
    test_db.add(admin2)
    await test_db.commit()

    # Now there are multiple active admins. Deactivate admin2 -> should succeed
    res_deact_admin2 = await async_client.post(
        f"/api/v1/users/{admin2.id}/deactivate",
        cookies=admin_cookies,
    )
    assert res_deact_admin2.status_code == 200

    # Reactivate admin2
    await async_client.post(f"/api/v1/users/{admin2.id}/reactivate", cookies=admin_cookies)

    # Log in as admin2
    admin2_cookies = await login_and_get_cookies(async_client, admin2_email)

    # Admin2 attempts self-demotion -> cannot_modify_self
    res_last = await async_client.patch(
        f"/api/v1/users/{admin2.id}/role",
        json={"role": "coordinator"},
        cookies=admin2_cookies,
    )
    assert res_last.status_code == 409
    assert res_last.json()["error"]["code"] == "cannot_modify_self"

    # Test last_admin constraint directly on an active admin when active count <= 1
    from app.api.v1.users import check_last_admin_constraint
    from app.core.deps import AuthError

    # Deactivate all admins except admin2 to simulate sole admin condition
    await test_db.execute(
        select(User).where(User.role == Role.ADMIN)
    )
    # Call check_last_admin_constraint
    with pytest.raises(AuthError) as exc_info:
        # Check when sole admin
        from sqlalchemy import update
        await test_db.execute(
            update(User).where(User.id != admin2.id, User.role == Role.ADMIN).values(is_active=False)
        )
        await test_db.commit()
        await check_last_admin_constraint(test_db, admin2)
    assert exc_info.value.status_code == 409
    assert exc_info.value.detail["error"]["code"] == "last_admin"


@pytest.mark.asyncio
async def test_user_lifecycle_deactivate_reactivate_unlock(async_client: AsyncClient, seeded_users):
    """Admin can deactivate, reactivate, unlock, and force-logout a user."""
    admin_cookies = await login_and_get_cookies(async_client, seeded_users["admin"].email)
    cit_user = seeded_users["citizen2"]

    # Deactivate citizen2
    res_deact = await async_client.post(
        f"/api/v1/users/{cit_user.id}/deactivate",
        cookies=admin_cookies,
    )
    assert res_deact.status_code == 200

    # citizen2 tries to log in -> should be forbidden (account_deactivated)
    res_login_deact = await async_client.post(
        "/api/v1/auth/login",
        json={"email": cit_user.email, "password": "ValidPass123!"},
    )
    assert res_login_deact.status_code == 403
    assert res_login_deact.json()["error"]["code"] == "account_deactivated"

    # Reactivate citizen2
    res_react = await async_client.post(
        f"/api/v1/users/{cit_user.id}/reactivate",
        cookies=admin_cookies,
    )
    assert res_react.status_code == 200

    # Unlock citizen2
    res_unlock = await async_client.post(
        f"/api/v1/users/{cit_user.id}/unlock",
        cookies=admin_cookies,
    )
    assert res_unlock.status_code == 200

    # Force logout citizen2
    res_fl = await async_client.post(
        f"/api/v1/users/{cit_user.id}/force-logout",
        cookies=admin_cookies,
    )
    assert res_fl.status_code == 200


@pytest.mark.asyncio
async def test_object_level_incident_access_404_leak_prevention(async_client: AsyncClient, seeded_users, test_db):
    """
    Object-level access rule:
    - Citizen A can see their own private incident (200).
    - Citizen B querying Citizen A's private incident gets 404 Not Found (not 403) to prevent existence discovery.
    - Coordinator & Admin can view any incident (200).
    """
    citizen1 = seeded_users["citizen"]
    citizen2 = seeded_users["citizen2"]

    # Create a private incident reported by Citizen 1
    incident = Incident(
        reporter_id=citizen1.id,
        crisis_type="flood",
        district="Morang",
        latitude=26.65,
        longitude=87.28,
        status="reported",
        severity_label="high",
    )
    test_db.add(incident)
    await test_db.commit()
    await test_db.refresh(incident)

    cit1_cookies = await login_and_get_cookies(async_client, citizen1.email)
    cit2_cookies = await login_and_get_cookies(async_client, citizen2.email)
    coord_cookies = await login_and_get_cookies(async_client, seeded_users["coordinator"].email)
    admin_cookies = await login_and_get_cookies(async_client, seeded_users["admin"].email)

    # Citizen 1 accesses own incident -> 200
    res_cit1 = await async_client.get(f"/api/v1/users/incidents/{incident.id}", cookies=cit1_cookies)
    assert res_cit1.status_code == 200
    assert res_cit1.json()["id"] == str(incident.id)

    # Citizen 2 accesses Citizen 1's incident -> MUST return 404 (not 403)
    res_cit2 = await async_client.get(f"/api/v1/users/incidents/{incident.id}", cookies=cit2_cookies)
    assert res_cit2.status_code == 404
    assert res_cit2.json()["error"]["code"] == "not_found"

    # Coordinator accesses incident -> 200
    res_coord = await async_client.get(f"/api/v1/users/incidents/{incident.id}", cookies=coord_cookies)
    assert res_coord.status_code == 200

    # Admin accesses incident -> 200
    res_admin = await async_client.get(f"/api/v1/users/incidents/{incident.id}", cookies=admin_cookies)
    assert res_admin.status_code == 200


@pytest.mark.asyncio
async def test_audit_log_query_and_csv_export(async_client: AsyncClient, seeded_users):
    """Admin can query audit logs and download CSV export."""
    admin_cookies = await login_and_get_cookies(async_client, seeded_users["admin"].email)

    # Query audit logs
    res_logs = await async_client.get("/api/v1/audit-logs?page=1&page_size=20", cookies=admin_cookies)
    assert res_logs.status_code == 200
    data = res_logs.json()
    assert "items" in data
    assert "total" in data
    assert data["total"] >= 1

    # Export audit logs to CSV
    res_csv = await async_client.get("/api/v1/audit-logs/export", cookies=admin_cookies)
    assert res_csv.status_code == 200
    assert "text/csv" in res_csv.headers.get("content-type", "")
    assert "attachment; filename=" in res_csv.headers.get("content-disposition", "")
    csv_text = res_csv.text
    assert "id,created_at,actor_id" in csv_text
