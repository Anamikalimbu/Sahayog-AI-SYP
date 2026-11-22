import csv
import io
import json
import logging
import math
from datetime import datetime, timezone
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_permission
from app.core.permissions import Permission
from app.db.session import get_db
from app.models.audit import AuditLog
from app.models.user import User
from app.schemas.audit import AuditLogRead, PaginatedAuditLogs

logger = logging.getLogger(__name__)

router = APIRouter()


def _build_audit_filter(
    action: Optional[str] = None,
    actor_id: Optional[UUID] = None,
    target_type: Optional[str] = None,
    target_id: Optional[str] = None,
    from_date: Optional[datetime] = None,
    to_date: Optional[datetime] = None,
):
    conditions = []
    if action:
        conditions.append(AuditLog.action == action)
    if actor_id:
        conditions.append(AuditLog.actor_id == actor_id)
    if target_type:
        conditions.append(AuditLog.target_type == target_type)
    if target_id:
        conditions.append(AuditLog.target_id == target_id)
    if from_date:
        conditions.append(AuditLog.created_at >= from_date)
    if to_date:
        conditions.append(AuditLog.created_at <= to_date)
    return conditions


@router.get(
    "",
    response_model=PaginatedAuditLogs,
    summary="List paginated audit logs with search filters",
)
async def list_audit_logs(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    action: Optional[str] = Query(None),
    actor_id: Optional[UUID] = Query(None),
    target_type: Optional[str] = Query(None),
    target_id: Optional[str] = Query(None),
    from_date: Optional[datetime] = Query(None),
    to_date: Optional[datetime] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permission.AUDIT_READ)),
):
    """
    Search and filter immutable audit events. Restricted to administrators.
    """
    conditions = _build_audit_filter(
        action=action,
        actor_id=actor_id,
        target_type=target_type,
        target_id=target_id,
        from_date=from_date,
        to_date=to_date,
    )

    # Count total
    count_stmt = select(func.count(AuditLog.id))
    if conditions:
        count_stmt = count_stmt.where(*conditions)
    total_result = await db.execute(count_stmt)
    total = total_result.scalar_one()

    # Query page
    offset = (page - 1) * page_size
    query_stmt = (
        select(AuditLog, User.full_name.label("actor_name"))
        .outerjoin(User, AuditLog.actor_id == User.id)
        .order_by(AuditLog.created_at.desc())
        .offset(offset)
        .limit(page_size)
    )
    if conditions:
        query_stmt = query_stmt.where(*conditions)

    result = await db.execute(query_stmt)
    rows = result.all()

    items = []
    for log, actor_name in rows:
        items.append(
            AuditLogRead(
                id=log.id,
                actor_id=log.actor_id,
                actor_name=actor_name,
                action=log.action,
                target_type=log.target_type,
                target_id=log.target_id,
                metadata=log.metadata_ or {},
                ip=log.ip,
                user_agent=log.user_agent,
                created_at=log.created_at,
            )
        )

    pages = math.ceil(total / page_size) if total > 0 else 1

    return PaginatedAuditLogs(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )


@router.get(
    "/export",
    summary="Export audit trail to CSV",
)
async def export_audit_logs(
    action: Optional[str] = Query(None),
    actor_id: Optional[UUID] = Query(None),
    target_type: Optional[str] = Query(None),
    target_id: Optional[str] = Query(None),
    from_date: Optional[datetime] = Query(None),
    to_date: Optional[datetime] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permission.AUDIT_READ)),
):
    """
    Exports filtered audit logs as a downloadable CSV. Restricted to administrators.
    """
    conditions = _build_audit_filter(
        action=action,
        actor_id=actor_id,
        target_type=target_type,
        target_id=target_id,
        from_date=from_date,
        to_date=to_date,
    )

    query_stmt = (
        select(AuditLog, User.full_name.label("actor_name"))
        .outerjoin(User, AuditLog.actor_id == User.id)
        .order_by(AuditLog.created_at.desc())
        .limit(5000)  # Safe upper cap for export
    )
    if conditions:
        query_stmt = query_stmt.where(*conditions)

    result = await db.execute(query_stmt)
    rows = result.all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "id",
        "created_at",
        "actor_id",
        "actor_name",
        "action",
        "target_type",
        "target_id",
        "ip",
        "user_agent",
        "metadata",
    ])

    for log, actor_name in rows:
        writer.writerow([
            str(log.id),
            log.created_at.isoformat() if log.created_at else "",
            str(log.actor_id) if log.actor_id else "",
            actor_name or "System",
            log.action,
            log.target_type,
            log.target_id or "",
            log.ip or "",
            log.user_agent or "",
            json.dumps(log.metadata_ or {}),
        ])

    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    filename = f"sahayog_audit_logs_{timestamp}.csv"

    return Response(
        content=output.getvalue(),
        media_type="text/csv",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "Cache-Control": "no-store",
        },
    )
