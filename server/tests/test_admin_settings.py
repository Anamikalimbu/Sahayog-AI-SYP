import uuid
import pytest
from httpx import AsyncClient


async def get_token_for(client: AsyncClient, email: str, password: str) -> str:
    res = await client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, f"Login failed for {email}: {res.text}"
    return res.json()["access_token"]


@pytest.mark.asyncio
async def test_admin_settings_rbac(client: AsyncClient):
    """Non-admin roles are rejected with 403; admin can GET and PUT settings."""
    citizen_token = await get_token_for(client, "citizen@sahayog.test", "Citizen123!")
    coord_token = await get_token_for(client, "coordinator@sahayog.test", "Coordinator123!")
    admin_token = await get_token_for(client, "admin@sahayog.test", "Admin123!")

    # 1. Citizen cannot read or write settings
    res = await client.get("/api/v1/admin/settings", headers={"Authorization": f"Bearer {citizen_token}"})
    assert res.status_code == 403

    res = await client.put(
        "/api/v1/admin/settings",
        json={"ai_confidence_threshold": 0.75},
        headers={"Authorization": f"Bearer {citizen_token}"}
    )
    assert res.status_code == 403

    # 2. Coordinator cannot write settings
    res = await client.put(
        "/api/v1/admin/settings",
        json={"ai_confidence_threshold": 0.75},
        headers={"Authorization": f"Bearer {coord_token}"}
    )
    assert res.status_code == 403

    # 3. Admin can read settings
    res = await client.get("/api/v1/admin/settings", headers={"Authorization": f"Bearer {admin_token}"})
    assert res.status_code == 200
    data = res.json()
    assert "ai_confidence_threshold" in data
    assert "duplicate_radius_meters" in data
    assert "duplicate_window_hours" in data
    assert "auto_approve_volunteers" in data

    # 4. Admin can update settings and generate audit log
    update_payload = {
        "ai_confidence_threshold": 80.0,  # test percentage normalization to 0.8
        "duplicate_radius_meters": 1500.0,
        "duplicate_window_hours": 48,
        "auto_approve_volunteers": True,
        "rate_limit_max_per_min": 120,
        "audit_log_retention_days": 180,
        "demo_mode": False
    }
    put_res = await client.put(
        "/api/v1/admin/settings",
        json=update_payload,
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert put_res.status_code == 200
    updated = put_res.json()
    assert updated["ai_confidence_threshold"] == 0.8
    assert updated["duplicate_radius_meters"] == 1500.0
    assert updated["duplicate_window_hours"] == 48
    assert updated["auto_approve_volunteers"] is True
    assert updated["rate_limit_max_per_min"] == 120
    assert updated["audit_log_retention_days"] == 180
    assert updated["demo_mode"] is False

    # 5. Check audit logs contain the settings update
    audit_res = await client.get("/api/v1/audit", headers={"Authorization": f"Bearer {admin_token}"})
    assert audit_res.status_code == 200
    audit_items = audit_res.json()["items"]
    actions = [a["action"] for a in audit_items]
    assert "update_system_settings" in actions


@pytest.mark.asyncio
async def test_volunteer_auto_approve_setting(client: AsyncClient):
    """When auto_approve_volunteers is True, new volunteers are approved immediately; when False, pending."""
    admin_token = await get_token_for(client, "admin@sahayog.test", "Admin123!")

    # Set auto_approve_volunteers = False
    await client.put(
        "/api/v1/admin/settings",
        json={
            "ai_confidence_threshold": 0.70,
            "duplicate_radius_meters": 1000.0,
            "duplicate_window_hours": 24,
            "auto_approve_volunteers": False,
            "rate_limit_max_per_min": 60,
            "audit_log_retention_days": 365,
            "demo_mode": True
        },
        headers={"Authorization": f"Bearer {admin_token}"}
    )

    # Register volunteer 1 -> status should be 'pending'
    v1_email = f"vol_pending_{uuid.uuid4().hex[:6]}@test.com"
    reg1 = await client.post("/api/v1/auth/register", json={
        "email": v1_email,
        "full_name": "Pending Volunteer",
        "password": "Password123!",
        "role": "volunteer",
        "phone": "+977-9800000091"
    })
    assert reg1.status_code == 201
    assert reg1.json()["user"]["approval_status"] == "pending"

    # Set auto_approve_volunteers = True
    await client.put(
        "/api/v1/admin/settings",
        json={
            "ai_confidence_threshold": 0.70,
            "duplicate_radius_meters": 1000.0,
            "duplicate_window_hours": 24,
            "auto_approve_volunteers": True,
            "rate_limit_max_per_min": 60,
            "audit_log_retention_days": 365,
            "demo_mode": True
        },
        headers={"Authorization": f"Bearer {admin_token}"}
    )

    # Register volunteer 2 -> status should be 'approved'
    v2_email = f"vol_approved_{uuid.uuid4().hex[:6]}@test.com"
    reg2 = await client.post("/api/v1/auth/register", json={
        "email": v2_email,
        "full_name": "Auto Approved Volunteer",
        "password": "Password123!",
        "role": "volunteer",
        "phone": "+977-9800000092"
    })
    assert reg2.status_code == 201
    assert reg2.json()["user"]["approval_status"] == "approved"

    # Reset auto_approve_volunteers back to False
    await client.put(
        "/api/v1/admin/settings",
        json={
            "ai_confidence_threshold": 0.70,
            "duplicate_radius_meters": 1000.0,
            "duplicate_window_hours": 24,
            "auto_approve_volunteers": False,
            "rate_limit_max_per_min": 60,
            "audit_log_retention_days": 365,
            "demo_mode": True
        },
        headers={"Authorization": f"Bearer {admin_token}"}
    )


@pytest.mark.asyncio
async def test_resource_types_crud(client: AsyncClient):
    """Admin CRUD for resource types (list, create, update, deactivate)."""
    admin_token = await get_token_for(client, "admin@sahayog.test", "Admin123!")
    coord_token = await get_token_for(client, "coordinator@sahayog.test", "Coordinator123!")

    # 1. Coordinator cannot create resource type
    fail_create = await client.post(
        "/api/v1/admin/resource-types",
        json={"name": "generators", "description": "Power backup generators"},
        headers={"Authorization": f"Bearer {coord_token}"}
    )
    assert fail_create.status_code == 403

    # 2. Admin creates a new resource type
    create_res = await client.post(
        "/api/v1/admin/resource-types",
        json={"name": "generators", "description": "Power backup generators"},
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert create_res.status_code == 201
    new_type = create_res.json()
    assert new_type["name"] == "generators"
    assert new_type["is_active"] is True
    rt_id = new_type["id"]

    # 3. GET /resources/types contains 'generators'
    types_res = await client.get("/api/v1/resources/types")
    assert types_res.status_code == 200
    types_list = types_res.json()
    assert "generators" in types_list

    # 4. Coordinator can create resource using 'generators'
    res_payload = {
        "name": "5kVA Honda Diesel Generator",
        "resource_type": "generators",
        "quantity": 10.0,
        "unit": "units",
        "location_text": "Dharan Municipal Yard",
        "contact_info": "+977-9801234567",
        "availability": "available",
        "low_stock_threshold": 2.0
    }
    create_resource_res = await client.post(
        "/api/v1/resources",
        json=res_payload,
        headers={"Authorization": f"Bearer {coord_token}"}
    )
    assert create_resource_res.status_code == 201
    assert create_resource_res.json()["resource_type"] == "generators"

    # 5. Admin updates / renames resource type
    update_res = await client.put(
        f"/api/v1/admin/resource-types/{rt_id}",
        json={"name": "power_generators", "description": "Emergency power generators"},
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert update_res.status_code == 200
    assert update_res.json()["name"] == "power_generators"

    # 6. Admin deactivates resource type
    deact_res = await client.delete(
        f"/api/v1/admin/resource-types/{rt_id}",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert deact_res.status_code == 200
    assert deact_res.json()["is_active"] is False

    # 7. GET /resources/types no longer contains deactivated type
    types_after = await client.get("/api/v1/resources/types")
    assert "power_generators" not in types_after.json()
