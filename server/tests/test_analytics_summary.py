import uuid
from datetime import datetime, timedelta, timezone

import pytest
from httpx import AsyncClient

from app.core.security import get_password_hash
from app.models.incident import Incident
from app.models.task import Task
from app.models.user import ApprovalStatusEnum, RoleEnum, User
from tests.conftest import TestAsyncSessionLocal


async def _login(client: AsyncClient, email: str, password: str) -> str:
    res = await client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


@pytest.mark.asyncio
async def test_analytics_summary_rbac_and_date_validation(client: AsyncClient):
    # Create an approved volunteer specifically for RBAC check
    vol_email = f"analytics_vol_{uuid.uuid4().hex[:6]}@sahayog.test"
    async with TestAsyncSessionLocal() as db:
        vol_user = User(
            email=vol_email,
            full_name="Analytics RBAC Volunteer",
            password_hash=get_password_hash("Volunteer123!"),
            role=RoleEnum.VOLUNTEER,
            approval_status=ApprovalStatusEnum.APPROVED,
            is_active=True,
        )
        db.add(vol_user)
        await db.commit()

    citizen_tok = await _login(client, "citizen@sahayog.test", "Citizen123!")
    volunteer_tok = await _login(client, vol_email, "Volunteer123!")
    coord_tok = await _login(client, "coordinator@sahayog.test", "Coordinator123!")
    admin_tok = await _login(client, "admin@sahayog.test", "Admin123!")

    # Citizen & Volunteer receive 403
    for tok in (citizen_tok, volunteer_tok):
        res = await client.get("/api/v1/analytics/summary", headers={"Authorization": f"Bearer {tok}"})
        assert res.status_code == 403

    # Coordinator & Admin receive 200
    for tok in (coord_tok, admin_tok):
        res = await client.get("/api/v1/analytics/summary", headers={"Authorization": f"Bearer {tok}"})
        assert res.status_code == 200, res.text

    coord_hdr = {"Authorization": f"Bearer {coord_tok}"}

    # Cap at 1 year (366 days)
    res_over = await client.get(
        "/api/v1/analytics/summary?from=2025-01-01&to=2026-06-01",
        headers=coord_hdr,
    )
    assert res_over.status_code == 400

    # from > to rejected
    res_inverted = await client.get(
        "/api/v1/analytics/summary?from=2026-12-05&to=2026-12-01",
        headers=coord_hdr,
    )
    assert res_inverted.status_code == 400

    # invalid format rejected
    res_bad_fmt = await client.get(
        "/api/v1/analytics/summary?from=not-a-date",
        headers=coord_hdr,
    )
    assert res_bad_fmt.status_code == 400


@pytest.mark.asyncio
async def test_analytics_summary_aggregation_correctness(client: AsyncClient):
    coord_tok = await _login(client, "coordinator@sahayog.test", "Coordinator123!")
    coord_hdr = {"Authorization": f"Bearer {coord_tok}"}

    unique_district = f"TestDist_{uuid.uuid4().hex[:6]}"
    base_time = datetime(2026, 11, 20, 8, 0, 0, tzinfo=timezone.utc)

    async with TestAsyncSessionLocal() as db:
        vol_a = User(
            email=f"vola_{uuid.uuid4().hex[:6]}@sahayog.test",
            full_name="Aasha Volunteer",
            password_hash=get_password_hash("Volunteer123!"),
            role=RoleEnum.VOLUNTEER,
            approval_status=ApprovalStatusEnum.APPROVED,
            is_active=True,
        )
        vol_b = User(
            email=f"volb_{uuid.uuid4().hex[:6]}@sahayog.test",
            full_name="Bikash Volunteer",
            password_hash=get_password_hash("Volunteer123!"),
            role=RoleEnum.VOLUNTEER,
            approval_status=ApprovalStatusEnum.APPROVED,
            is_active=True,
        )
        db.add_all([vol_a, vol_b])
        await db.flush()

        inc1 = Incident(
            public_id=f"SG-T1-{uuid.uuid4().hex[:4]}",
            title="Flooded Ward 3",
            raw_text="River flooding homes",
            crisis_type="flood",
            latitude=26.6,
            longitude=87.2,
            location_text="Ward 3",
            district=unique_district,
            status="resolved",
            priority_label="critical",
            created_at=base_time,
            updated_at=base_time,
        )
        inc2 = Incident(
            public_id=f"SG-T2-{uuid.uuid4().hex[:4]}",
            title="Landslide Highway",
            raw_text="Road blocked by mudslide",
            crisis_type="landslide",
            latitude=26.7,
            longitude=87.3,
            location_text="Highway",
            district=unique_district,
            status="closed",
            priority_label="high",
            created_at=base_time,
            updated_at=base_time,
        )
        inc3 = Incident(
            public_id=f"SG-T3-{uuid.uuid4().hex[:4]}",
            title="Fire Outbreak",
            raw_text="Market fire",
            crisis_type="fire",
            latitude=26.8,
            longitude=87.4,
            location_text="Bazar",
            district=unique_district,
            status="assigned",
            priority_label="low",
            created_at=base_time + timedelta(days=1),
            updated_at=base_time + timedelta(days=1),
        )
        db.add_all([inc1, inc2, inc3])
        await db.flush()

        # Duplicate report merged into inc1
        inc4_dup = Incident(
            public_id=f"SG-T4-{uuid.uuid4().hex[:4]}",
            title="Duplicate Ward 3 Flood",
            raw_text="Duplicate report",
            crisis_type="flood",
            latitude=26.6,
            longitude=87.2,
            location_text="Ward 3",
            district=unique_district,
            status="reported",
            priority_label="critical",
            duplicate_of_id=inc1.id,
            created_at=base_time + timedelta(days=1),
            updated_at=base_time + timedelta(days=1),
        )
        # Draft incident that MUST be excluded from all metrics
        inc_draft = Incident(
            public_id=f"SG-TD-{uuid.uuid4().hex[:4]}",
            title="Offline Draft",
            raw_text="Unsent draft",
            crisis_type="medical",
            latitude=26.6,
            longitude=87.2,
            location_text="Home",
            district=unique_district,
            status="reported",
            priority_label="medium",
            is_draft=True,
            created_at=base_time,
            updated_at=base_time,
        )
        db.add_all([inc4_dup, inc_draft])
        await db.flush()

        # Assign tasks with exact latencies: 2h (inc1), 4h (inc2), 6h (inc3) -> avg = 4.0h, median = 4.0h
        t1 = Task(
            incident_id=inc1.id,
            assigned_to=vol_a.id,
            title="Evacuate families",
            description="Boat dispatch",
            status="confirmed",
            created_at=inc1.created_at + timedelta(hours=2),
            updated_at=inc1.created_at + timedelta(hours=2),
        )
        t2 = Task(
            incident_id=inc2.id,
            assigned_to=vol_a.id,
            title="Clear road debris",
            description="JCB support",
            status="completed",
            created_at=inc2.created_at + timedelta(hours=4),
            updated_at=inc2.created_at + timedelta(hours=4),
        )
        t3 = Task(
            incident_id=inc3.id,
            assigned_to=vol_b.id,
            title="Fire suppression",
            description="Deliver extinguishers",
            status="in_progress",
            created_at=inc3.created_at + timedelta(hours=6),
            updated_at=inc3.created_at + timedelta(hours=6),
        )
        t4 = Task(
            incident_id=inc3.id,
            assigned_to=vol_b.id,
            title="Second fire task",
            description="Perimeter safety",
            status="assigned",
            created_at=inc3.created_at + timedelta(hours=7),
            updated_at=inc3.created_at + timedelta(hours=7),
        )
        db.add_all([t1, t2, t3, t4])
        await db.commit()

    res = await client.get(
        f"/api/v1/analytics/summary?district={unique_district}&from=2026-11-20&to=2026-11-22",
        headers=coord_hdr,
    )
    assert res.status_code == 200, res.text
    payload = res.json()

    # Totals & rates
    assert payload["total_reports"] == 4
    assert payload["resolution_rate"] == 50.0  # 2 of 4 (resolved + closed)
    assert payload["duplicates_merged_count"] == 1
    assert payload["active_volunteers"] == 1  # only vol_b has open tasks

    # Groupings
    assert payload["by_status"] == {"resolved": 1, "closed": 1, "assigned": 1, "reported": 1}
    assert payload["by_crisis_type"] == {"flood": 2, "landslide": 1, "fire": 1}
    assert payload["by_severity"] == {"critical": 2, "high": 1, "low": 1}
    assert payload["by_district"] == [{"district": unique_district, "count": 4}]

    # Daily trend across 2026-11-20..2026-11-22
    assert payload["reports_per_day"] == [
        {"date": "2026-11-20", "count": 2},
        {"date": "2026-11-21", "count": 2},
        {"date": "2026-11-22", "count": 0},
    ]

    # Time to assign (first task per incident: 2h, 4h, 6h)
    assert payload["time_to_assign"]["sample_size"] == 3
    assert payload["time_to_assign"]["avg_hours"] == 4.0
    assert payload["time_to_assign"]["median_hours"] == 4.0

    # Skipped missing columns
    assert payload["time_to_verify"] is None
    assert payload["time_to_resolve"] is None
    assert set(payload["unavailable_metrics"]) == {"time_to_verify", "time_to_resolve"}

    # Volunteer workload
    vol_map = {v["name"]: v for v in payload["open_tasks_per_volunteer"]}
    assert vol_map["Bikash Volunteer"]["open_tasks"] == 2
    assert vol_map["Bikash Volunteer"]["completed_tasks"] == 0
    assert vol_map["Aasha Volunteer"]["open_tasks"] == 0
    assert vol_map["Aasha Volunteer"]["completed_tasks"] == 2
