import asyncio
import uuid
from datetime import datetime, timedelta, timezone

import pytest
from httpx import AsyncClient
from sqlalchemy import select

from app.core.config import Settings
from app.models.public import Alert
from tests.conftest import TestAsyncSessionLocal
from app.services.alert_ingest import (
    BipadSource,
    DhmSource,
    HazardSource,
    MockFloodSource,
    RawReading,
    evaluate_reading,
    ingest_hazard_alerts,
    render_alert_content,
)


class _BrokenSource(HazardSource):
    source_name = "broken"

    async def fetch(self):
        raise RuntimeError("Upstream connection dropped")


class _SlowSource(HazardSource):
    source_name = "slow"

    async def fetch(self):
        await asyncio.sleep(0.5)
        return []


@pytest.mark.asyncio
async def test_threshold_rule_engine_and_stubs():
    cfg = Settings(
        ALERT_FLOOD_WARNING_DEFAULT_M=5.0,
        ALERT_FLOOD_DANGER_DEFAULT_M=6.5,
        ALERT_WARNING_RATIO=1.0,
        ALERT_DANGER_RATIO=1.0,
    )

    below = RawReading(
        external_id="r-1",
        river_name="Bagmati",
        district="Lalitpur",
        water_level=3.2,
        warning_level=4.0,
        danger_level=5.0,
        timestamp="2026-12-04T10:00:00Z",
    )
    warn = RawReading(
        external_id="r-2",
        river_name="Narayani",
        district="Chitwan",
        water_level=7.5,
        warning_level=7.3,
        danger_level=8.0,
        timestamp="2026-12-04T10:00:00Z",
    )
    crit = RawReading(
        external_id="r-3",
        river_name="Saptakoshi",
        district="Sunsari",
        water_level=7.8,
        warning_level=6.0,
        danger_level=7.0,
        timestamp="2026-12-04T10:00:00Z",
    )
    # Fallback to Settings defaults when station thresholds are omitted
    default_warn = RawReading(
        external_id="r-4",
        river_name="Babai",
        district="Bardiya",
        water_level=5.5,
        timestamp="2026-12-04T10:00:00Z",
    )

    assert evaluate_reading(below, cfg) is None
    assert evaluate_reading(warn, cfg) == "warning"
    assert evaluate_reading(crit, cfg) == "critical"
    assert evaluate_reading(default_warn, cfg) == "warning"

    # Boundary equality (>= warning / >= danger)
    exact_warn = RawReading(
        external_id="r-eq-w",
        river_name="Babai",
        district="Bardiya",
        water_level=5.0,
        timestamp="2026-12-04T10:00:00Z",
    )
    exact_crit = RawReading(
        external_id="r-eq-c",
        river_name="Babai",
        district="Bardiya",
        water_level=6.5,
        timestamp="2026-12-04T10:00:00Z",
    )
    assert evaluate_reading(exact_warn, cfg) == "warning"
    assert evaluate_reading(exact_crit, cfg) == "critical"

    # Configured multiplier shifts threshold sensitivity cleanly
    strict_cfg = Settings(ALERT_WARNING_RATIO=0.5, ALERT_DANGER_RATIO=0.6)
    assert evaluate_reading(below, strict_cfg) == "critical"

    # Bilingual template produces non-empty EN & NE strings
    title, title_ne, body, body_ne = render_alert_content(crit, "critical", cfg)
    assert "Saptakoshi" in title and "Sunsari" in title
    assert len(title_ne) > 5 and len(body_ne) > 10 and "7.80" in body

    # Real external source adapters must remain explicit TODO stubs
    with pytest.raises(NotImplementedError, match="TODO: needs data access"):
        await BipadSource().fetch()
    with pytest.raises(NotImplementedError, match="TODO: needs data access"):
        await DhmSource().fetch()


@pytest.mark.asyncio
async def test_ingest_error_isolation_timeout_and_duplicates(setup_test_database):
    cfg = Settings(ALERT_INGEST_TIMEOUT_SECONDS=0.05)
    sample_records = [
        {
            "external_id": "unit-dup-1",
            "river_name": "Tinau River",
            "river_name_ne": "तिनाउ नदी",
            "district": "Rupandehi",
            "district_ne": "रुपन्देही",
            "water_level": 5.9,
            "warning_level": 4.8,
            "danger_level": 5.5,
            "timestamp": "2026-12-04T12:00:00Z",
        },
        {
            # Duplicate within same batch should be skipped cleanly
            "external_id": "unit-dup-1",
            "river_name": "Tinau River",
            "district": "Rupandehi",
            "water_level": 5.9,
            "warning_level": 4.8,
            "danger_level": 5.5,
            "timestamp": "2026-12-04T12:00:00Z",
        },
    ]

    async with TestAsyncSessionLocal() as db:
        summary = await ingest_hazard_alerts(
            db=db,
            sources=[_BrokenSource(), _SlowSource(), MockFloodSource(records=sample_records)],
            cfg=cfg,
            notify_admins=False,
        )
        await db.commit()

        assert summary.created_count == 1
        assert summary.skipped_duplicates == 1
        assert len(summary.errors) == 2

        created = (
            await db.execute(select(Alert).where(Alert.external_id == "unit-dup-1"))
        ).scalar_one()
        assert created.status == "draft"
        assert created.source == "mock"
        assert created.level == "critical"

        # Clean up isolated test row so subsequent endpoint tests see pristine state
        await db.delete(created)
        await db.commit()


async def _login(client: AsyncClient, email: str, password: str) -> str:
    res = await client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


@pytest.mark.asyncio
async def test_alert_pipeline_rbac_approval_rejection_and_public_filtering(client: AsyncClient):
    citizen_token = await _login(client, "citizen@sahayog.test", "Citizen123!")
    coord_token = await _login(client, "coordinator@sahayog.test", "Coordinator123!")
    admin_token = await _login(client, "admin@sahayog.test", "Admin123!")

    # 1. RBAC checks: citizen & coordinator must get 403 on all admin alert endpoints
    for tok in (citizen_token, coord_token):
        hdr = {"Authorization": f"Bearer {tok}"}
        assert (await client.get("/api/v1/admin/alerts", headers=hdr)).status_code == 403
        assert (await client.post("/api/v1/admin/alerts/ingest", headers=hdr)).status_code == 403
        fake_id = str(uuid.uuid4())
        assert (await client.post(f"/api/v1/admin/alerts/{fake_id}/approve", headers=hdr)).status_code == 403
        assert (
            await client.post(
                f"/api/v1/admin/alerts/{fake_id}/reject",
                json={"reason": "Not authorized"},
                headers=hdr,
            )
        ).status_code == 403

    admin_hdr = {"Authorization": f"Bearer {admin_token}"}

    # 2. Trigger mock ingestion -> creates 3 drafts (2 critical, 1 warning), skips Bagmati (below warning)
    ingest_res = await client.post("/api/v1/admin/alerts/ingest", headers=admin_hdr)
    assert ingest_res.status_code == 200, ingest_res.text
    ingest_data = ingest_res.json()
    assert ingest_data["fetched"] == 4
    assert ingest_data["created"] == 3
    assert ingest_data["skipped"] == 0
    assert ingest_data["created_count"] == 3
    assert ingest_data["below_threshold"] == 1
    assert ingest_data["skipped_duplicates"] == 0
    assert len(ingest_data["created_ids"]) == 3

    # 3. Duplicate ingest skips already-ingested external_ids
    dup_res = await client.post("/api/v1/admin/alerts/ingest", headers=admin_hdr)
    assert dup_res.status_code == 200
    assert dup_res.json()["fetched"] == 4
    assert dup_res.json()["created"] == 0
    assert dup_res.json()["skipped"] == 3
    assert dup_res.json()["created_count"] == 0
    assert dup_res.json()["skipped_duplicates"] == 3

    # 4. Admin lists drafts; public /alerts MUST NOT show any draft
    drafts_res = await client.get("/api/v1/admin/alerts?status=draft", headers=admin_hdr)
    assert drafts_res.status_code == 200
    drafts = drafts_res.json()
    assert len(drafts) >= 3
    draft_ids = {d["id"] for d in drafts}

    pub_before = await client.get("/api/v1/public/alerts?limit=50")
    assert pub_before.status_code == 200
    pub_before_ids = {a["id"] for a in pub_before.json()}
    assert draft_ids.isdisjoint(pub_before_ids)

    # Admin should have received an in-app notification pointing to /admin/alerts
    notif_res = await client.get("/api/v1/notifications", headers=admin_hdr)
    assert notif_res.status_code == 200
    assert any(n.get("type") == "alert_draft_pending" and n.get("link") == "/admin/alerts" for n in notif_res.json())

    # 5. Approve one draft with edited EN + NE copy -> becomes visible on /public/alerts
    target_approve = drafts[0]
    approve_res = await client.post(
        f"/api/v1/admin/alerts/{target_approve['id']}/approve",
        json={
            "title": "Verified Flood Evacuation: Koshi Basin",
            "title_ne": "प्रमाणित बाढी चेतावनी: कोशी क्षेत्र",
        },
        headers=admin_hdr,
    )
    assert approve_res.status_code == 200, approve_res.text
    approved = approve_res.json()
    assert approved["status"] == "published"
    assert approved["reviewed_by"] is not None
    assert approved["reviewed_at"] is not None
    assert approved["title"] == "Verified Flood Evacuation: Koshi Basin"

    pub_after = await client.get("/api/v1/public/alerts?limit=50")
    assert pub_after.status_code == 200
    matched_pub = [a for a in pub_after.json() if a["id"] == target_approve["id"]]
    assert len(matched_pub) == 1
    assert matched_pub[0]["source"] == "mock"
    assert matched_pub[0]["reviewed_by"] is not None

    # 6. Reject another draft -> empty reason rejected (422), valid reason hides permanently from public
    target_reject = drafts[1]
    bad_rej = await client.post(
        f"/api/v1/admin/alerts/{target_reject['id']}/reject",
        json={"reason": "x"},
        headers=admin_hdr,
    )
    assert bad_rej.status_code == 422

    rej_res = await client.post(
        f"/api/v1/admin/alerts/{target_reject['id']}/reject",
        json={"reason": "False sensor spike confirmed by DHM engineer"},
        headers=admin_hdr,
    )
    assert rej_res.status_code == 200
    rejected = rej_res.json()
    assert rejected["status"] == "rejected"
    assert rejected["reject_reason"] == "False sensor spike confirmed by DHM engineer"

    pub_ids_final = {a["id"] for a in (await client.get("/api/v1/public/alerts?limit=50")).json()}
    assert target_reject["id"] not in pub_ids_final

    # 7. Audit logs contain alert.ingest_drafts, alert.approve, and alert.reject
    audit_res = await client.get("/api/v1/audit?limit=50", headers=admin_hdr)
    assert audit_res.status_code == 200
    audit_data = audit_res.json()
    audit_items = audit_data.get("items", audit_data.get("logs", [])) if isinstance(audit_data, dict) else audit_data
    actions = {entry["action"] for entry in audit_items}
    assert {"alert.ingest_drafts", "alert.approve", "alert.reject"}.issubset(actions)

    # 8. Expired published alert is NOT returned by /public/alerts
    async with TestAsyncSessionLocal() as db:
        expired_alert = Alert(
            level="warning",
            title="Expired Test Flood Alert",
            body="Should not be returned after expiry.",
            district="Jhapa",
            status="published",
            source="manual",
            expires_at=datetime.now(timezone.utc) - timedelta(minutes=10),
        )
        db.add(expired_alert)
        await db.commit()
        expired_id = str(expired_alert.id)

    pub_expired_check = await client.get("/api/v1/public/alerts?limit=50")
    assert all(a["id"] != expired_id for a in pub_expired_check.json())
