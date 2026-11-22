import logging
from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_permission
from app.core.permissions import ApprovalStatus, Permission, Role
from app.db.session import get_db
from app.models.audit import AuditLog
from app.models.department import Department
from app.models.public import Incident, Resource
from app.models.user import User, VolunteerProfile
from app.schemas.admin import AdminStats, DepartmentCreate, DepartmentRead
from app.services.audit import log_audit_event

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get(
    "/stats",
    response_model=AdminStats,
    summary="Get high-level system overview stats for Admin dashboard",
)
async def get_admin_stats(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permission.SETTINGS_MANAGE)),
):
    """
    Returns administrative metrics including user counts, pending approvals,
    incident volume, and audit log volume.
    """
    # User counts
    total_users = (await db.execute(select(func.count(User.id)))).scalar_one()
    active_users = (
        await db.execute(select(func.count(User.id)).where(User.is_active == True))
    ).scalar_one()

    # Volunteer counts
    total_volunteers = (
        await db.execute(select(func.count(User.id)).where(User.role == Role.VOLUNTEER))
    ).scalar_one()

    active_volunteers = (
        await db.execute(
            select(func.count(User.id)).where(
                User.role == Role.VOLUNTEER,
                User.is_active == True,
                User.approval_status == ApprovalStatus.APPROVED,
            )
        )
    ).scalar_one()

    pending_volunteers = (
        await db.execute(
            select(func.count(User.id)).where(
                User.role == Role.VOLUNTEER,
                User.approval_status == ApprovalStatus.PENDING,
            )
        )
    ).scalar_one()

    # Incident counts
    total_incidents = (await db.execute(select(func.count(Incident.id)))).scalar_one()
    active_incidents = (
        await db.execute(
            select(func.count(Incident.id)).where(
                Incident.status.in_(["reported", "verified", "in_progress", "dispatched"])
            )
        )
    ).scalar_one()

    # Resource counts
    total_resources = (await db.execute(select(func.count(Resource.id)))).scalar_one()

    # Audit events count
    audit_events_count = (await db.execute(select(func.count(AuditLog.id)))).scalar_one()

    return AdminStats(
        total_users=total_users,
        active_users=active_users,
        total_volunteers=total_volunteers,
        active_volunteers=active_volunteers,
        pending_volunteers=pending_volunteers,
        total_incidents=total_incidents,
        active_incidents=active_incidents,
        total_resources=total_resources,
        audit_events_count=audit_events_count,
    )


@router.get(
    "/departments",
    response_model=List[DepartmentRead],
    summary="List all departments with user counts",
)
async def list_departments(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permission.SETTINGS_MANAGE)),
):
    """
    List all coordination departments.
    """
    stmt = (
        select(Department, func.count(User.id).label("user_count"))
        .outerjoin(User, Department.id == User.department_id)
        .group_by(Department.id)
        .order_by(Department.name.asc())
    )
    result = await db.execute(stmt)
    rows = result.all()

    items = []
    for dept, u_count in rows:
        items.append(
            DepartmentRead(
                id=dept.id,
                name=dept.name,
                code=dept.code,
                description=dept.description,
                user_count=u_count,
                created_at=dept.created_at,
            )
        )
    return items


@router.post(
    "/departments",
    response_model=DepartmentRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new coordination department",
)
async def create_department(
    payload: DepartmentCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permission.SETTINGS_MANAGE)),
):
    """
    Register a new municipal or agency department.
    """
    existing = (
        await db.execute(select(Department).where(Department.code == payload.code.upper()))
    ).scalar_one_or_none()

    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "error": {
                    "code": "department_exists",
                    "message": f"Department with code '{payload.code.upper()}' already exists.",
                }
            },
        )

    dept = Department(
        name=payload.name.strip(),
        code=payload.code.strip().upper(),
        description=payload.description.strip() if payload.description else None,
    )
    db.add(dept)

    await log_audit_event(
        db=db,
        action="department_created",
        target_type="department",
        target_id=dept.id,
        actor_id=current_user.id,
        metadata={"name": dept.name, "code": dept.code},
        ip=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )

    await db.commit()
    await db.refresh(dept)

    return DepartmentRead(
        id=dept.id,
        name=dept.name,
        code=dept.code,
        description=dept.description,
        user_count=0,
        created_at=dept.created_at,
    )
