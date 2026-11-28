import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app

pytestmark = pytest.mark.asyncio


async def test_task_lifecycle_and_state_machine():
    # 1. Login as coordinator and create a task
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as coord_client:
        c_login = await coord_client.post(
            "/api/v1/auth/login",
            json={"email": "coordinator@sahayog.test", "password": "Coordinator123!"}
        )
        assert c_login.status_code == 200

        # Get volunteer user
        vols_res = await coord_client.get("/api/v1/volunteers")
        assert vols_res.status_code == 200
        volunteers = vols_res.json()
        assert len(volunteers) >= 1
        vol_id = volunteers[0]["user_id"]

        # Get an incident
        inc_res = await coord_client.get("/api/v1/incidents")
        assert inc_res.status_code == 200
        incidents = inc_res.json()["items"]
        assert len(incidents) >= 1
        inc_id = incidents[0]["id"]

        # Get an available resource
        res_res = await coord_client.get("/api/v1/resources")
        assert res_res.status_code == 200
        resources = res_res.json()["items"]
        res_item = resources[0]
        res_id = res_item["id"]
        initial_allocated = res_item["allocated_quantity"]

        # Create Task with resource allocation
        task_create_res = await coord_client.post(
            "/api/v1/tasks",
            json={
                "incident_id": inc_id,
                "assigned_to": vol_id,
                "title": "Deliver essential flood relief kit",
                "description": "Transport first aid kit and blankets to primary school evacuation center.",
                "priority": "high",
                "resource_id": res_id,
                "allocated_quantity": 1.0,
            }
        )
        assert task_create_res.status_code == 201
        task = task_create_res.json()
        task_id = task["id"]
        assert task["status"] == "assigned"
        assert task["allocated_quantity"] == 1.0

        # Verify resource allocated_quantity increased
        res_after = await coord_client.get(f"/api/v1/resources/{res_id}")
        assert res_after.json()["allocated_quantity"] == initial_allocated + 1.0

    # 2. Login as volunteer and test state machine
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as vol_client:
        v_login = await vol_client.post(
            "/api/v1/auth/login",
            json={"email": "volunteer@sahayog.test", "password": "Volunteer123!"}
        )
        assert v_login.status_code == 200

        # Test illegal transition: assigned -> completed (must fail with 409 Conflict)
        illegal_res = await vol_client.post(f"/api/v1/tasks/{task_id}/complete", json={})
        assert illegal_res.status_code == 409

        # Accept task: assigned -> accepted
        accept_res = await vol_client.post(f"/api/v1/tasks/{task_id}/accept")
        assert accept_res.status_code == 200
        assert accept_res.json()["status"] == "accepted"

        # Update progress: accepted -> in_progress
        prog_res = await vol_client.post(
            f"/api/v1/tasks/{task_id}/progress",
            json={"status": "in_progress", "progress_notes": "En route to community center"}
        )
        assert prog_res.status_code == 200
        assert prog_res.json()["status"] == "in_progress"

        # Upload evidence
        ev_res = await vol_client.post(
            f"/api/v1/tasks/{task_id}/evidence",
            json={"file_path": "/uploads/delivery_proof.jpg", "note": "Delivered to ward representative"}
        )
        assert ev_res.status_code == 201

        # Complete task: in_progress -> completed
        comp_res = await vol_client.post(
            f"/api/v1/tasks/{task_id}/complete",
            json={"completion_notes": "All supplies safely handed over."}
        )
        assert comp_res.status_code == 200
        assert comp_res.json()["status"] == "completed"

    # 3. Coordinator confirms task: completed -> confirmed
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as coord_client:
        c_login = await coord_client.post(
            "/api/v1/auth/login",
            json={"email": "coordinator@sahayog.test", "password": "Coordinator123!"}
        )
        confirm_res = await coord_client.post(f"/api/v1/tasks/{task_id}/confirm")
        assert confirm_res.status_code == 200
        assert confirm_res.json()["status"] == "confirmed"
        assert confirm_res.json()["confirmed_by"] is not None


async def test_task_rejection_restores_resource():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as coord_client:
        await coord_client.post(
            "/api/v1/auth/login",
            json={"email": "coordinator@sahayog.test", "password": "Coordinator123!"}
        )
        vols = (await coord_client.get("/api/v1/volunteers")).json()
        incs = (await coord_client.get("/api/v1/incidents")).json()["items"]
        res_list = (await coord_client.get("/api/v1/resources")).json()["items"]

        target_res = res_list[0]
        initial_allocated = target_res["allocated_quantity"]

        # Create task
        task_res = await coord_client.post(
            "/api/v1/tasks",
            json={
                "incident_id": incs[0]["id"],
                "assigned_to": vols[0]["user_id"],
                "title": "Task to be rejected",
                "description": "Test rejection behavior",
                "resource_id": target_res["id"],
                "allocated_quantity": 2.0,
            }
        )
        assert task_res.status_code == 201
        task_id = task_res.json()["id"]

    # Volunteer rejects task
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as vol_client:
        await vol_client.post(
            "/api/v1/auth/login",
            json={"email": "volunteer@sahayog.test", "password": "Volunteer123!"}
        )
        reject_res = await vol_client.post(
            f"/api/v1/tasks/{task_id}/reject",
            json={"reject_reason": "Road submerged, cannot access route safely"}
        )
        assert reject_res.status_code == 200
        assert reject_res.json()["status"] == "rejected"
        assert reject_res.json()["reject_reason"] == "Road submerged, cannot access route safely"

    # Verify resource was returned
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as coord_client:
        await coord_client.post(
            "/api/v1/auth/login",
            json={"email": "coordinator@sahayog.test", "password": "Coordinator123!"}
        )
        res_after = await coord_client.get(f"/api/v1/resources/{target_res['id']}")
        assert res_after.json()["allocated_quantity"] == initial_allocated


async def test_ai_task_prioritization_and_management():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as coord_client:
        # 1. Login as coordinator
        login_res = await coord_client.post(
            "/api/v1/auth/login",
            json={"email": "coordinator@sahayog.test", "password": "Coordinator123!"}
        )
        assert login_res.status_code == 200

        # 2. Test GET /api/v1/tasks/prioritization
        prio_res = await coord_client.get("/api/v1/tasks/prioritization")
        assert prio_res.status_code == 200
        prio_data = prio_res.json()
        assert "prioritized_tasks" in prio_data
        assert "stalled_tasks" in prio_data
        assert "metrics" in prio_data
        assert "total_active_tasks" in prio_data["metrics"]
        assert "critical_urgency_count" in prio_data["metrics"]

        # 3. Test GET /api/v1/tasks/ai-suggest for an incident
        incs_res = await coord_client.get("/api/v1/incidents")
        assert incs_res.status_code == 200
        incidents = incs_res.json()["items"]
        assert len(incidents) >= 1
        test_incident = incidents[0]

        suggest_res = await coord_client.get(f"/api/v1/tasks/ai-suggest?incident_id={test_incident['id']}")
        assert suggest_res.status_code == 200
        suggest_data = suggest_res.json()
        assert suggest_data["incident_id"] == test_incident["id"]
        assert "tasks" in suggest_data or "suggested_tasks" in suggest_data
        suggested_list = suggest_data.get("tasks") or suggest_data.get("suggested_tasks")
        assert len(suggested_list) >= 1
        first_suggested = suggested_list[0]
        assert "title" in first_suggested
        assert "priority" in first_suggested
        assert "recommended_volunteer" in first_suggested
        assert "recommended_resource" in first_suggested

        # 4. Create a task to test guidance and reassignment
        vols_res = await coord_client.get("/api/v1/volunteers")
        volunteers = vols_res.json()
        assert len(volunteers) >= 1
        target_vol = volunteers[0]

        task_res = await coord_client.post(
            "/api/v1/tasks",
            json={
                "incident_id": test_incident["id"],
                "assigned_to": target_vol["user_id"],
                "title": "Flood search and rescue mission",
                "description": "Evacuate stranded elderly citizens from ward 3 school area.",
                "priority": "critical",
            }
        )
        assert task_res.status_code == 201
        new_task = task_res.json()
        task_id = new_task["id"]

        # 5. Test GET /api/v1/tasks/{id}/ai-guidance
        guidance_res = await coord_client.get(f"/api/v1/tasks/{task_id}/ai-guidance")
        assert guidance_res.status_code == 200
        guidance_data = guidance_res.json()
        assert guidance_data["task_id"] == task_id
        assert "precautions" in guidance_data
        assert len(guidance_data["precautions"]) >= 1
        assert "gear_checklist" in guidance_data
        assert len(guidance_data["gear_checklist"]) >= 1
        assert "sop_steps" in guidance_data
        assert len(guidance_data["sop_steps"]) >= 1

        # 6. Test POST /api/v1/tasks/{id}/ai-reassign
        reassign_res = await coord_client.post(f"/api/v1/tasks/{task_id}/ai-reassign")
        # If there are available standby volunteers, returns 200 with new assigned_to
        # If no other standby volunteer is available, returns 400 with detail
        assert reassign_res.status_code in [200, 400]
        if reassign_res.status_code == 200:
            reassigned = reassign_res.json()
            assert reassigned["id"] == task_id
            assert reassigned["status"] == "assigned"

