from datetime import datetime, timedelta, timezone
from typing import Dict, List, Optional, Tuple
from fastapi import HTTPException, status
from sqlalchemy import case, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.incident import Incident, IncidentStatusEnum
from app.models.task import Task, TaskStatusEnum
from app.models.user import User
from app.schemas.analytics import (
    AnalyticsDateRangeOut,
    AnalyticsSummaryOut,
    DailyTrendPoint,
    DistrictCountItem,
    DurationStatsOut,
    VolunteerWorkloadItem,
)

MAX_RANGE_DAYS = 366
DEFAULT_RANGE_DAYS = 30

OPEN_TASK_STATUSES = (
    TaskStatusEnum.ASSIGNED.value,
    TaskStatusEnum.ACCEPTED.value,
    TaskStatusEnum.ON_THE_WAY.value,
    TaskStatusEnum.IN_PROGRESS.value,
)
COMPLETED_TASK_STATUSES = (
    TaskStatusEnum.COMPLETED.value,
    TaskStatusEnum.CONFIRMED.value,
)
RESOLVED_INCIDENT_STATUSES = (
    IncidentStatusEnum.RESOLVED.value,
    IncidentStatusEnum.CLOSED.value,
)


def parse_analytics_date_range(
    from_str: Optional[str],
    to_str: Optional[str],
) -> Tuple[datetime, datetime]:
    """Parse optional ?from= and ?to= parameters and enforce the 1-year cap."""
    now_utc = datetime.now(timezone.utc)

    def _parse(raw: str, is_end: bool) -> datetime:
        val = raw.strip().replace("Z", "+00:00")
        try:
            if len(val) == 10:
                dt = datetime.strptime(val, "%Y-%m-%d").replace(tzinfo=timezone.utc)
                if is_end:
                    dt = dt.replace(hour=23, minute=59, second=59, microsecond=999999)
                return dt
            dt = datetime.fromisoformat(val)
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
            return dt.astimezone(timezone.utc)
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid date parameter '{raw}'. Use ISO-8601 or YYYY-MM-DD.",
            ) from exc

    to_dt = _parse(to_str, is_end=True) if to_str and to_str.strip() else now_utc
    from_dt = (
        _parse(from_str, is_end=False)
        if from_str and from_str.strip()
        else to_dt - timedelta(days=DEFAULT_RANGE_DAYS)
    )

    if from_dt > to_dt:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="'from' date must be earlier than or equal to 'to' date.",
        )

    if (to_dt - from_dt) > timedelta(days=MAX_RANGE_DAYS):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Date range is capped at 1 year (366 days).",
        )

    return from_dt, to_dt


async def build_analytics_summary(
    db: AsyncSession,
    from_str: Optional[str] = None,
    to_str: Optional[str] = None,
    district: Optional[str] = None,
) -> AnalyticsSummaryOut:
    """Compute response performance metrics entirely via SQL aggregations."""
    from_dt, to_dt = parse_analytics_date_range(from_str, to_str)
    clean_district = district.strip() if district and district.strip() and district.strip().lower() != "all" else None

    inc_filters = [
        Incident.is_draft.is_(False),
        Incident.created_at >= from_dt,
        Incident.created_at <= to_dt,
    ]
    if clean_district:
        inc_filters.append(func.lower(Incident.district) == clean_district.lower())

    # 1. Total reports, resolved count, and merged duplicates in one SQL query
    totals_stmt = select(
        func.count(Incident.id).label("total"),
        func.count(case((Incident.status.in_(RESOLVED_INCIDENT_STATUSES), 1))).label("resolved"),
        func.count(case((Incident.duplicate_of_id.isnot(None), 1))).label("duplicates"),
    ).where(*inc_filters)
    totals_row = (await db.execute(totals_stmt)).one()
    total_reports = int(totals_row.total or 0)
    resolved_count = int(totals_row.resolved or 0)
    duplicates_merged = int(totals_row.duplicates or 0)
    resolution_rate = round((resolved_count / total_reports) * 100.0, 1) if total_reports > 0 else 0.0

    # 2. Groupings: by_status, by_crisis_type, by_severity (priority_label), by_district (top 10)
    status_rows = (
        await db.execute(
            select(Incident.status, func.count(Incident.id))
            .where(*inc_filters)
            .group_by(Incident.status)
        )
    ).all()
    by_status: Dict[str, int] = {str(r[0]): int(r[1]) for r in status_rows}

    crisis_rows = (
        await db.execute(
            select(Incident.crisis_type, func.count(Incident.id))
            .where(*inc_filters)
            .group_by(Incident.crisis_type)
        )
    ).all()
    by_crisis_type: Dict[str, int] = {str(r[0]): int(r[1]) for r in crisis_rows}

    severity_rows = (
        await db.execute(
            select(Incident.priority_label, func.count(Incident.id))
            .where(*inc_filters)
            .group_by(Incident.priority_label)
        )
    ).all()
    by_severity: Dict[str, int] = {str(r[0]): int(r[1]) for r in severity_rows}

    district_rows = (
        await db.execute(
            select(Incident.district, func.count(Incident.id).label("cnt"))
            .where(*inc_filters)
            .group_by(Incident.district)
            .order_by(func.count(Incident.id).desc(), Incident.district.asc())
            .limit(10)
        )
    ).all()
    by_district = [DistrictCountItem(district=str(r[0]), count=int(r[1])) for r in district_rows]

    # 3. Reports per day trend (SQL GROUP BY DATE, zero-filled across bounded date window)
    day_expr = func.date(Incident.created_at)
    daily_rows = (
        await db.execute(
            select(day_expr.label("day"), func.count(Incident.id))
            .where(*inc_filters)
            .group_by(day_expr)
            .order_by(day_expr.asc())
        )
    ).all()
    daily_counts = {str(r[0])[:10]: int(r[1]) for r in daily_rows if r[0] is not None}

    reports_per_day: List[DailyTrendPoint] = []
    cursor_day = from_dt.date()
    end_day = to_dt.date()
    while cursor_day <= end_day:
        iso_day = cursor_day.isoformat()
        reports_per_day.append(DailyTrendPoint(date=iso_day, count=daily_counts.get(iso_day, 0)))
        cursor_day += timedelta(days=1)

    # 4. Time-to-assign (first Task.created_at - Incident.created_at) in SQL (avg & median)
    # Note: time_to_verify and time_to_resolve are skipped because incidents lacks verified_at / resolved_at.
    first_task_sub = (
        select(
            Task.incident_id.label("incident_id"),
            func.min(Task.created_at).label("assigned_at"),
        )
        .group_by(Task.incident_id)
        .subquery()
    )

    dialect_name = db.bind.dialect.name if db.bind is not None else ("sqlite" if "sqlite" in settings.DATABASE_URL else "postgresql")
    if dialect_name == "sqlite":
        raw_hours_expr = (
            func.julianday(first_task_sub.c.assigned_at) - func.julianday(Incident.created_at)
        ) * 24.0
    else:
        raw_hours_expr = (
            func.extract("epoch", first_task_sub.c.assigned_at - Incident.created_at) / 3600.0
        )

    clamped_hours_expr = case((raw_hours_expr < 0.0, 0.0), else_=raw_hours_expr).label("hours")

    durations_cte = (
        select(clamped_hours_expr)
        .select_from(Incident)
        .join(first_task_sub, first_task_sub.c.incident_id == Incident.id)
        .where(*inc_filters)
        .cte("assign_durations")
    )

    agg_assign_row = (
        await db.execute(
            select(
                func.avg(durations_cte.c.hours).label("avg_h"),
                func.count(durations_cte.c.hours).label("cnt"),
            )
        )
    ).one()
    assign_sample = int(agg_assign_row.cnt or 0)
    avg_assign_hours = round(float(agg_assign_row.avg_h), 2) if assign_sample > 0 and agg_assign_row.avg_h is not None else None

    median_assign_hours: Optional[float] = None
    if assign_sample > 0:
        ranked_cte = (
            select(
                durations_cte.c.hours.label("hours"),
                func.row_number().over(order_by=durations_cte.c.hours.asc()).label("rn"),
                func.count().over().label("cnt"),
            )
            .cte("ranked_assign_durations")
        )
        median_val = (
            await db.execute(
                select(func.avg(ranked_cte.c.hours)).where(
                    ranked_cte.c.rn.in_([(ranked_cte.c.cnt + 1) / 2, (ranked_cte.c.cnt + 2) / 2])
                )
            )
        ).scalar_one_or_none()
        if median_val is not None:
            median_assign_hours = round(float(median_val), 2)

    # 5. Open tasks & completed tasks per volunteer (SQL aggregation)
    task_filters = [
        Incident.is_draft.is_(False),
        Task.created_at >= from_dt,
        Task.created_at <= to_dt,
    ]
    if clean_district:
        task_filters.append(func.lower(Incident.district) == clean_district.lower())

    open_count_expr = func.count(case((Task.status.in_(OPEN_TASK_STATUSES), 1))).label("open_tasks")
    completed_count_expr = func.count(case((Task.status.in_(COMPLETED_TASK_STATUSES), 1))).label("completed_tasks")

    vol_rows = (
        await db.execute(
            select(
                User.id,
                User.full_name,
                open_count_expr,
                completed_count_expr,
                func.count(Task.id).label("total_tasks"),
            )
            .select_from(Task)
            .join(User, User.id == Task.assigned_to)
            .join(Incident, Incident.id == Task.incident_id)
            .where(*task_filters)
            .group_by(User.id, User.full_name)
            .order_by(open_count_expr.desc(), completed_count_expr.desc(), User.full_name.asc())
        )
    ).all()

    open_tasks_per_volunteer = [
        VolunteerWorkloadItem(
            volunteer_id=str(row.id),
            name=row.full_name,
            open_tasks=int(row.open_tasks or 0),
            completed_tasks=int(row.completed_tasks or 0),
            total_tasks=int(row.total_tasks or 0),
        )
        for row in vol_rows
    ]
    active_volunteers = sum(1 for v in open_tasks_per_volunteer if v.open_tasks > 0)

    return AnalyticsSummaryOut(
        date_range=AnalyticsDateRangeOut(
            from_date=from_dt,
            to_date=to_dt,
            district=clean_district,
        ),
        total_reports=total_reports,
        resolution_rate=resolution_rate,
        duplicates_merged_count=duplicates_merged,
        active_volunteers=active_volunteers,
        by_status=by_status,
        by_crisis_type=by_crisis_type,
        by_district=by_district,
        by_severity=by_severity,
        time_to_assign=DurationStatsOut(
            avg_hours=avg_assign_hours,
            median_hours=median_assign_hours,
            sample_size=assign_sample,
        ),
        time_to_verify=None,
        time_to_resolve=None,
        unavailable_metrics=["time_to_verify", "time_to_resolve"],
        open_tasks_per_volunteer=open_tasks_per_volunteer,
        reports_per_day=reports_per_day,
    )
