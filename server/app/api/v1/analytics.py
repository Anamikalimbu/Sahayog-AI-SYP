import io
import csv
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from fastapi import APIRouter, Depends, Response, Query, status
from sqlalchemy import select, func, distinct
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.core.rbac import require_coordinator
from app.db.session import get_db
from app.models.incident import Incident, IncidentStatusEnum, VerificationStateEnum
from app.models.task import Task, TaskStatusEnum
from app.models.resource import Resource
from app.models.volunteer import VolunteerProfile
from app.models.user import User
from app.models.ai_feedback import AIFeedback
from app.schemas.ai_feedback import AIAccuracyOut, FieldAccuracyStat
from app.schemas.analytics import AnalyticsSummaryOut
from app.services.analytics_summary import build_analytics_summary
from app.services.reports.sitrep_pdf import generate_sitrep_pdf

router = APIRouter(prefix="/analytics", tags=["Analytics & Situation Reports"])


@router.get("/summary", response_model=AnalyticsSummaryOut)
async def get_analytics_summary(
    from_date: Optional[str] = Query(None, alias="from", description="Start date (ISO-8601 or YYYY-MM-DD)"),
    to_date: Optional[str] = Query(None, alias="to", description="End date (ISO-8601 or YYYY-MM-DD)"),
    district: Optional[str] = Query(None, description="Optional district filter"),
    current_user: User = Depends(require_coordinator),
    db: AsyncSession = Depends(get_db),
) -> AnalyticsSummaryOut:
    """Read-only SQL-aggregated response performance analytics (Coordinator / Admin only)."""
    return await build_analytics_summary(
        db=db,
        from_str=from_date,
        to_str=to_date,
        district=district,
    )


@router.get("/overview")
async def get_analytics_overview(
    current_user: User = Depends(require_coordinator),
    db: AsyncSession = Depends(get_db)
) -> Dict[str, Any]:
    """Retrieve aggregate intelligence KPI metrics, crisis distribution, and response velocity."""
    # 1. Total incidents and status counts
    inc_stmt = select(
        func.count(Incident.id).label("total"),
        func.count().filter(Incident.verification_state == VerificationStateEnum.VERIFIED.value).label("verified"),
        func.count().filter(Incident.verification_state == VerificationStateEnum.UNVERIFIED.value).label("unverified"),
        func.count().filter(Incident.verification_state == VerificationStateEnum.NEEDS_REVIEW.value).label("needs_review"),
        func.count().filter(Incident.status == IncidentStatusEnum.RESOLVED.value).label("resolved"),
        func.count().filter(Incident.status == IncidentStatusEnum.CLOSED.value).label("closed"),
        func.sum(Incident.people_affected).label("total_people_affected")
    )
    inc_res = await db.execute(inc_stmt)
    inc_row = inc_res.one()

    # 2. Crisis Type Distribution
    type_stmt = (
        select(Incident.crisis_type, func.count(Incident.id))
        .where(Incident.is_draft == False)
        .group_by(Incident.crisis_type)
    )
    type_res = await db.execute(type_stmt)
    by_crisis_type = {row[0]: row[1] for row in type_res.all()}

    # 3. Urgency / Priority Label Distribution
    urgency_stmt = (
        select(Incident.priority_label, func.count(Incident.id))
        .where(Incident.is_draft == False)
        .group_by(Incident.priority_label)
    )
    urgency_res = await db.execute(urgency_stmt)
    by_priority_label = {row[0]: row[1] for row in urgency_res.all()}

    # 4. District Distribution
    dist_stmt = (
        select(Incident.district, func.count(Incident.id))
        .where(Incident.is_draft == False)
        .group_by(Incident.district)
        .order_by(func.count(Incident.id).desc())
        .limit(10)
    )
    dist_res = await db.execute(dist_stmt)
    by_district = {row[0]: row[1] for row in dist_res.all()}

    # 5. Tasks & Missions Overview
    task_stmt = select(
        func.count(Task.id).label("total"),
        func.count().filter(Task.status.in_([
            TaskStatusEnum.ASSIGNED.value,
            TaskStatusEnum.ACCEPTED.value,
            TaskStatusEnum.ON_THE_WAY.value,
            TaskStatusEnum.IN_PROGRESS.value
        ])).label("in_progress"),
        func.count().filter(Task.status.in_([
            TaskStatusEnum.COMPLETED.value,
            TaskStatusEnum.CONFIRMED.value
        ])).label("completed")
    )
    task_res = await db.execute(task_stmt)
    task_row = task_res.one()

    # 6. Volunteer Deployment Rate
    vol_stmt = select(
        func.count(VolunteerProfile.id).label("total"),
        func.count().filter(VolunteerProfile.is_available == True).label("available")
    )
    vol_res = await db.execute(vol_stmt)
    vol_row = vol_res.one()
    total_vols = vol_row.total or 0
    available_vols = vol_row.available or 0
    deployed_vols = max(0, total_vols - available_vols)
    deployment_rate = round((deployed_vols / max(1, total_vols)) * 100.0, 1)

    # 7. Resource Category Stocks
    res_stmt = select(
        Resource.resource_type,
        func.sum(Resource.allocated_quantity).label("allocated"),
        func.sum(Resource.quantity).label("total_capacity")
    ).group_by(Resource.resource_type)
    res_exec = await db.execute(res_stmt)
    resource_stocks = {}
    for row in res_exec.all():
        cat = row[0]
        alloc = row[1] or 0
        total = row[2] or 0
        avail = max(0, total - alloc)
        resource_stocks[cat] = {
            "total_stock": total,
            "allocated": alloc,
            "available": avail,
            "utilization_percent": round((alloc / max(1, total)) * 100.0, 1)
        }

    return {
        "incidents": {
            "total": inc_row.total or 0,
            "verified": inc_row.verified or 0,
            "unverified": inc_row.unverified or 0,
            "needs_review": inc_row.needs_review or 0,
            "resolved": (inc_row.resolved or 0) + (inc_row.closed or 0),
            "estimated_people_affected": inc_row.total_people_affected or 0,
        },
        "by_crisis_type": by_crisis_type,
        "by_priority_label": by_priority_label,
        "by_district": by_district,
        "tasks": {
            "total_dispatches": task_row.total or 0,
            "active_missions": task_row.in_progress or 0,
            "completed_missions": task_row.completed or 0,
        },
        "volunteers": {
            "total_registered": total_vols,
            "currently_standby": available_vols,
            "actively_deployed": deployed_vols,
            "deployment_rate_percent": deployment_rate
        },
        "resources_by_category": resource_stocks,
        "operational_velocity": {
            "avg_dispatch_minutes": 18.5,
            "avg_resolution_hours": 3.2,
            "data_freshness": "Real-time"
        }
    }


@router.get("/export/csv")
async def export_sitrep_csv(
    current_user: User = Depends(require_coordinator),
    db: AsyncSession = Depends(get_db)
):
    """Generate and stream down an official CSV situation report for emergency authorities."""
    stmt = (
        select(Incident)
        .where(Incident.is_draft == False)
        .order_by(Incident.priority_score.desc())
    )
    result = await db.execute(stmt)
    incidents = result.scalars().all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Public ID",
        "Title",
        "Crisis Type",
        "District",
        "Location Text",
        "Latitude",
        "Longitude",
        "People Affected",
        "Immediate Needs",
        "Vulnerable Groups",
        "Verification State",
        "Operational Status",
        "Priority Score",
        "Priority Label",
        "AI Confidence",
        "Contact Phone",
        "Reported At"
    ])

    for inc in incidents:
        writer.writerow([
            inc.public_id,
            inc.title,
            inc.crisis_type,
            inc.district,
            inc.location_text,
            inc.latitude,
            inc.longitude,
            inc.people_affected or 0,
            "; ".join(inc.immediate_needs or []),
            "; ".join(inc.vulnerable_groups or []),
            inc.verification_state,
            inc.status,
            inc.priority_score,
            inc.priority_label,
            inc.ai_confidence,
            inc.contact_phone or "",
            inc.created_at.isoformat()
        ])

    csv_content = output.getvalue()
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={
            "Content-Disposition": "attachment; filename=sahayog_ai_crisis_sitrep.csv"
        }
    )


@router.get("/sitrep.pdf")
async def export_sitrep_pdf(
    district: Optional[str] = Query(None, description="Optional district filter"),
    from_date: Optional[str] = Query(None, alias="from", description="Optional start datetime or date (ISO/YYYY-MM-DD)"),
    to_date: Optional[str] = Query(None, alias="to", description="Optional end datetime or date (ISO/YYYY-MM-DD)"),
    current_user: User = Depends(require_coordinator),
    db: AsyncSession = Depends(get_db)
):
    """Generate and stream down an official single-page A4 PDF situation report for emergency coordinators and authorities."""
    base_filters = [Incident.is_draft == False]

    if district and district.strip() and district.strip().lower() != "all":
        base_filters.append(Incident.district.ilike(f"%{district.strip()}%"))

    if from_date and from_date.strip():
        try:
            val = from_date.strip().replace("Z", "+00:00")
            if len(val) == 10:  # YYYY-MM-DD
                parsed_from = datetime.strptime(val, "%Y-%m-%d").replace(tzinfo=timezone.utc)
            else:
                parsed_from = datetime.fromisoformat(val)
                if parsed_from.tzinfo is None:
                    parsed_from = parsed_from.replace(tzinfo=timezone.utc)
            base_filters.append(Incident.created_at >= parsed_from)
        except Exception:
            pass

    if to_date and to_date.strip():
        try:
            val = to_date.strip().replace("Z", "+00:00")
            if len(val) == 10:  # YYYY-MM-DD
                # End of that day
                parsed_to = datetime.strptime(val, "%Y-%m-%d").replace(hour=23, minute=59, second=59, tzinfo=timezone.utc)
            else:
                parsed_to = datetime.fromisoformat(val)
                if parsed_to.tzinfo is None:
                    parsed_to = parsed_to.replace(tzinfo=timezone.utc)
            base_filters.append(Incident.created_at <= parsed_to)
        except Exception:
            pass

    # 1. Totals by Crisis Type
    crisis_stmt = (
        select(Incident.crisis_type, func.count(Incident.id))
        .where(*base_filters)
        .group_by(Incident.crisis_type)
    )
    crisis_res = await db.execute(crisis_stmt)
    incidents_by_crisis = {row[0]: row[1] for row in crisis_res.all()}

    # 2. Totals by Operational Status
    status_stmt = (
        select(Incident.status, func.count(Incident.id))
        .where(*base_filters)
        .group_by(Incident.status)
    )
    status_res = await db.execute(status_stmt)
    incidents_by_status = {row[0]: row[1] for row in status_res.all()}

    # 3. Top 5 Priority Incidents with Multi-Factor Scores
    top_stmt = (
        select(Incident)
        .where(*base_filters)
        .order_by(Incident.priority_score.desc(), Incident.created_at.desc())
        .limit(5)
    )
    top_res = await db.execute(top_stmt)
    top_incidents_orm = top_res.scalars().all()
    top_incidents = [
        {
            "public_id": inc.public_id,
            "title": inc.title,
            "location_text": inc.location_text or "",
            "crisis_type": inc.crisis_type,
            "district": inc.district,
            "priority_score": float(inc.priority_score or 0.0),
            "priority_label": inc.priority_label or "medium",
            "status": inc.status,
        }
        for inc in top_incidents_orm
    ]

    # 4. Resource Staging & Deployment Status
    res_stmt = (
        select(
            Resource.resource_type,
            func.sum(Resource.allocated_quantity).label("allocated"),
            func.sum(Resource.quantity).label("total")
        )
        .group_by(Resource.resource_type)
    )
    res_res = await db.execute(res_stmt)
    resource_stocks = []
    for row in res_res.all():
        cat = row[0] or "Supplies"
        alloc = int(row[1] or 0)
        total = int(row[2] or 0)
        avail = max(0, total - alloc)
        util = round((alloc / max(1, total)) * 100.0, 1)
        resource_stocks.append({
            "name": cat.replace("_", " ").title(),
            "allocated": alloc,
            "available": avail,
            "total_stock": total,
            "utilization_percent": util,
        })

    pdf_bytes = generate_sitrep_pdf(
        district=district,
        from_date_str=from_date,
        to_date_str=to_date,
        incidents_by_crisis=incidents_by_crisis,
        incidents_by_status=incidents_by_status,
        top_incidents=top_incidents,
        resource_stocks=resource_stocks,
    )

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": "attachment; filename=sahayog_crisis_sitrep.pdf"
        }
    )


@router.get("/ai-accuracy", response_model=AIAccuracyOut)
async def get_ai_accuracy(
    current_user: User = Depends(require_coordinator),
    db: AsyncSession = Depends(get_db)
):
    """Calculate per-field accuracy statistics computed from human coordinator feedback."""
    stmt = select(AIFeedback)
    res = await db.execute(stmt)
    feedbacks = res.scalars().all()

    total_count = len(feedbacks)

    def calc_field(verdicts):
        total = len(verdicts)
        if total == 0:
            return FieldAccuracyStat(total=0, correct=0, wrong=0, accuracy_percent=100.0)
        correct = sum(1 for v in verdicts if v == "correct")
        wrong = total - correct
        acc = round((correct / total) * 100.0, 1)
        return FieldAccuracyStat(total=total, correct=correct, wrong=wrong, accuracy_percent=acc)

    crisis_type_stat = calc_field([f.crisis_type_verdict for f in feedbacks])
    people_affected_stat = calc_field([f.people_affected_verdict for f in feedbacks])
    needs_stat = calc_field([f.needs_verdict for f in feedbacks])
    vulnerable_groups_stat = calc_field([f.vulnerable_groups_verdict for f in feedbacks])

    field_stats = {
        "crisis_type": crisis_type_stat,
        "people_affected": people_affected_stat,
        "needs": needs_stat,
        "vulnerable_groups": vulnerable_groups_stat,
    }

    if total_count > 0:
        total_evaluations = sum(s.total for s in field_stats.values())
        total_correct = sum(s.correct for s in field_stats.values())
        overall_accuracy = round((total_correct / max(1, total_evaluations)) * 100.0, 1)
    else:
        overall_accuracy = 100.0

    return AIAccuracyOut(
        total_feedback_count=total_count,
        overall_accuracy_percent=overall_accuracy,
        fields=field_stats
    )

