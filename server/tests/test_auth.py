import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_health_endpoints(client: AsyncClient):
    response = await client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"

    v1_response = await client.get("/api/v1/health")
    assert v1_response.status_code == 200
    assert v1_response.json()["version"] == "v1"


@pytest.mark.asyncio
async def test_citizen_registration_success(client: AsyncClient):
    payload = {
        "email": "newcitizen@test.com",
        "full_name": "New Citizen User",
        "password": "SecurePassword123!",
        "role": "citizen",
        "phone": "+977-9800000001",
        "preferred_language": "ne"
    }
    response = await client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["user"]["email"] == "newcitizen@test.com"
    assert data["user"]["role"] == "citizen"
    assert data["user"]["approval_status"] == "approved"


@pytest.mark.asyncio
async def test_volunteer_registration_requires_pending_approval(client: AsyncClient):
    payload = {
        "email": "newvolunteer@test.com",
        "full_name": "New Volunteer User",
        "password": "SecurePassword123!",
        "role": "volunteer",
        "phone": "+977-9800000002",
        "preferred_language": "en"
    }
    response = await client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["user"]["role"] == "volunteer"
    assert data["user"]["approval_status"] == "pending"


@pytest.mark.asyncio
async def test_registration_forbids_admin_or_coordinator_self_selection(client: AsyncClient):
    admin_payload = {
        "email": "rogueadmin@test.com",
        "full_name": "Rogue Admin",
        "password": "SecurePassword123!",
        "role": "admin"
    }
    response = await client.post("/api/v1/auth/register", json=admin_payload)
    assert response.status_code == 400
    assert "Public self-registration is permitted for Citizen and Volunteer roles only" in response.json()["detail"]


@pytest.mark.asyncio
async def test_login_flow(client: AsyncClient):
    # Valid login
    login_res = await client.post("/api/v1/auth/login", json={
        "email": "citizen@sahayog.test",
        "password": "Citizen123!"
    })
    assert login_res.status_code == 200
    data = login_res.json()
    assert data["user"]["email"] == "citizen@sahayog.test"
    access_token = data["access_token"]
    refresh_token = data["refresh_token"]

    # Access /auth/me with bearer token
    me_res = await client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {access_token}"})
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "citizen@sahayog.test"

    # Refresh token
    ref_res = await client.post("/api/v1/auth/refresh", json={"refresh_token": refresh_token})
    assert ref_res.status_code == 200
    assert "access_token" in ref_res.json()

    # Invalid login
    bad_login = await client.post("/api/v1/auth/login", json={
        "email": "citizen@sahayog.test",
        "password": "WrongPassword!"
    })
    assert bad_login.status_code == 401


@pytest.mark.asyncio
async def test_google_auth_citizen_flow(client: AsyncClient):
    # 1. Auto-register new citizen via Google endpoint
    res1 = await client.post("/api/v1/auth/google", json={
        "email": "anamika.citizen@gmail.com",
        "full_name": "Anamika Limbu"
    })
    assert res1.status_code == 200
    data1 = res1.json()
    assert "access_token" in data1
    assert data1["user"]["email"] == "anamika.citizen@gmail.com"
    assert data1["user"]["full_name"] == "Anamika Limbu"
    assert data1["user"]["role"] == "citizen"
    assert data1["user"]["approval_status"] == "approved"

    # 2. Subsequent login with same Google account
    res2 = await client.post("/api/v1/auth/google", json={
        "email": "anamika.citizen@gmail.com"
    })
    assert res2.status_code == 200
    data2 = res2.json()
    assert data2["user"]["id"] == data1["user"]["id"]
    assert "access_token" in data2

    # 3. Can access authenticated citizen endpoints with the token
    me_res = await client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {data2['access_token']}"})
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "anamika.citizen@gmail.com"

