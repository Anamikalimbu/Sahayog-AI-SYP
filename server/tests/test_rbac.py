import pytest
from httpx import AsyncClient


async def get_token_for(client: AsyncClient, email: str, password: str) -> str:
    res = await client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, f"Login failed for {email}: {res.text}"
    return res.json()["access_token"]


@pytest.mark.asyncio
async def test_rbac_access_matrix(client: AsyncClient):
    # 1. Unauthenticated request to protected route (before any login cookies set)
    no_auth_res = await client.get("/api/v1/departments")
    assert no_auth_res.status_code == 401

    admin_token = await get_token_for(client, "admin@sahayog.test", "Admin123!")
    coord_token = await get_token_for(client, "coordinator@sahayog.test", "Coordinator123!")
    vol_token = await get_token_for(client, "volunteer@sahayog.test", "Volunteer123!")
    citizen_token = await get_token_for(client, "citizen@sahayog.test", "Citizen123!")
    assert no_auth_res.status_code == 401

    # 2. List departments (Allowed for any authenticated user)
    res_citizen = await client.get("/api/v1/departments", headers={"Authorization": f"Bearer {citizen_token}"})
    assert res_citizen.status_code == 200

    # 3. List users (Requires Coordinator or Admin)
    # Citizen -> 403
    res_users_citizen = await client.get("/api/v1/users", headers={"Authorization": f"Bearer {citizen_token}"})
    assert res_users_citizen.status_code == 403

    # Volunteer -> 403
    res_users_vol = await client.get("/api/v1/users", headers={"Authorization": f"Bearer {vol_token}"})
    assert res_users_vol.status_code == 403

    # Coordinator -> 200
    res_users_coord = await client.get("/api/v1/users", headers={"Authorization": f"Bearer {coord_token}"})
    assert res_users_coord.status_code == 200

    # Admin -> 200
    res_users_admin = await client.get("/api/v1/users", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_users_admin.status_code == 200

    # 4. Create department (Admin only)
    dept_payload = {
        "name": "New Test Response Unit",
        "district": "Sankhuwasabha",
        "description": "Remote mountain response station"
    }

    # Coordinator trying to create department -> 403
    res_dept_coord = await client.post(
        "/api/v1/departments",
        json=dept_payload,
        headers={"Authorization": f"Bearer {coord_token}"}
    )
    assert res_dept_coord.status_code == 403

    # Admin creating department -> 201
    res_dept_admin = await client.post(
        "/api/v1/departments",
        json=dept_payload,
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert res_dept_admin.status_code == 201
    assert res_dept_admin.json()["name"] == "New Test Response Unit"


@pytest.mark.asyncio
async def test_admin_volunteer_approval_flow(client: AsyncClient):
    admin_token = await get_token_for(client, "admin@sahayog.test", "Admin123!")

    # Find pending volunteer
    users_res = await client.get(
        "/api/v1/users?role=volunteer&approval_status=pending",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert users_res.status_code == 200
    pending_volunteers = users_res.json()["items"]
    assert len(pending_volunteers) > 0
    target_vol = pending_volunteers[0]

    # Approve volunteer
    approve_res = await client.post(
        f"/api/v1/users/{target_vol['id']}/approve",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert approve_res.status_code == 200
    assert approve_res.json()["approval_status"] == "approved"
