import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app

pytestmark = pytest.mark.asyncio


async def test_resources_access_and_crud():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # 1. Unauthenticated request to list resources
        res = await client.get("/api/v1/resources")
        assert res.status_code == 401

        # 2. Login as coordinator
        coord_login = await client.post(
            "/api/v1/auth/login",
            json={"email": "coordinator@sahayog.test", "password": "Coordinator123!"}
        )
        assert coord_login.status_code == 200

        # 3. List seeded resources
        list_res = await client.get("/api/v1/resources")
        assert list_res.status_code == 200
        data = list_res.json()
        assert "items" in data
        assert data["total"] >= 1

        # 4. Create new resource as coordinator
        create_res = await client.post(
            "/api/v1/resources",
            json={
                "name": "Emergency Portable Water Tanks (5,000L)",
                "resource_type": "water",
                "quantity": 10.0,
                "unit": "tanks",
                "latitude": 26.8378,
                "longitude": 87.1592,
                "location_text": "Chatara Staging Yard, Sunsari",
                "contact_info": "+977-9812345678",
                "availability": "available",
                "low_stock_threshold": 3.0,
                "provider_org": "Nepal Red Cross Society",
            }
        )
        assert create_res.status_code == 201
        created_resource = create_res.json()
        assert created_resource["name"] == "Emergency Portable Water Tanks (5,000L)"
        resource_id = created_resource["id"]

        # 5. Update resource
        update_res = await client.patch(
            f"/api/v1/resources/{resource_id}",
            json={"quantity": 15.0}
        )
        assert update_res.status_code == 200
        assert update_res.json()["quantity"] == 15.0

        # 6. Filter by low stock
        low_res = await client.get("/api/v1/resources?low_stock_only=true")
        assert low_res.status_code == 200


async def test_ai_resource_prioritization_and_allocation():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Login as coordinator
        coord_login = await client.post(
            "/api/v1/auth/login",
            json={"email": "coordinator@sahayog.test", "password": "Coordinator123!"}
        )
        assert coord_login.status_code == 200

        # Fetch AI resource prioritization
        prio_res = await client.get("/api/v1/resources/prioritization")
        assert prio_res.status_code == 200
        data = prio_res.json()
        assert "prioritized_allocations" in data
        assert "demand_summary" in data
        assert "total_active_incidents" in data

        if len(data["prioritized_allocations"]) > 0:
            top_allocation = data["prioritized_allocations"][0]
            assert "urgency_score" in top_allocation
            assert "urgency_label" in top_allocation
            assert "ai_rationale" in top_allocation
            res_id = top_allocation["resource_id"]
            inc_id = top_allocation["incident_id"]

            # Allocate units using the new endpoint
            alloc_res = await client.post(
                f"/api/v1/resources/{res_id}/allocate",
                json={
                    "incident_id": inc_id,
                    "quantity": 1.0,
                    "notes": "Emergency AI dispatch allocation"
                }
            )
            assert alloc_res.status_code == 200
            alloc_data = alloc_res.json()
            assert alloc_data["allocated_quantity"] >= 1.0

