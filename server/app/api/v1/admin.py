import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_db
from app.core.rbac import require_admin
from app.core.config import settings
from app.models.user import User
from app.models.settings import SystemSetting, get_or_create_system_settings
from app.models.resource import ResourceType
from app.schemas.admin import (
    SystemSettingsIn,
    SystemSettingsOut,
    ResourceTypeCreate,
    ResourceTypeUpdate,
    ResourceTypeOut,
)
from app.services.audit import log_audit_event

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/settings", response_model=SystemSettingsOut)
async def get_system_settings(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Retrieve current system governance and engine settings (Admin only)."""
    settings_obj = await get_or_create_system_settings(db)
    return settings_obj


@router.put("/settings", response_model=SystemSettingsOut)
async def update_system_settings(
    settings_in: SystemSettingsIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Update system settings with audit logging (Admin only)."""
    settings_obj = await get_or_create_system_settings(db)

    before_state = {
        "ai_confidence_threshold": settings_obj.ai_confidence_threshold,
        "duplicate_radius_meters": settings_obj.duplicate_radius_meters,
        "duplicate_window_hours": settings_obj.duplicate_window_hours,
        "auto_approve_volunteers": settings_obj.auto_approve_volunteers,
        "rate_limit_max_per_min": settings_obj.rate_limit_max_per_min,
        "audit_log_retention_days": settings_obj.audit_log_retention_days,
        "demo_mode": settings_obj.demo_mode,
    }

    settings_obj.ai_confidence_threshold = settings_in.ai_confidence_threshold
    settings_obj.duplicate_radius_meters = settings_in.duplicate_radius_meters
    settings_obj.duplicate_window_hours = settings_in.duplicate_window_hours
    settings_obj.auto_approve_volunteers = settings_in.auto_approve_volunteers
    settings_obj.rate_limit_max_per_min = settings_in.rate_limit_max_per_min
    settings_obj.audit_log_retention_days = settings_in.audit_log_retention_days
    settings_obj.demo_mode = settings_in.demo_mode
    settings_obj.updated_by = current_user.id

    after_state = {
        "ai_confidence_threshold": settings_obj.ai_confidence_threshold,
        "duplicate_radius_meters": settings_obj.duplicate_radius_meters,
        "duplicate_window_hours": settings_obj.duplicate_window_hours,
        "auto_approve_volunteers": settings_obj.auto_approve_volunteers,
        "rate_limit_max_per_min": settings_obj.rate_limit_max_per_min,
        "audit_log_retention_days": settings_obj.audit_log_retention_days,
        "demo_mode": settings_obj.demo_mode,
    }

    await log_audit_event(
        db=db,
        action="update_system_settings",
        entity_type="system_settings",
        entity_id=str(settings_obj.id),
        actor_id=current_user.id,
        before=before_state,
        after=after_state,
    )

    await db.commit()
    await db.refresh(settings_obj)
    return settings_obj


# -------------------------------------------------------------
# Admin Resource Types CRUD
# -------------------------------------------------------------

@router.get("/resource-types", response_model=List[ResourceTypeOut])
async def list_resource_types(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """List all resource types including inactive ones (Admin only)."""
    stmt = select(ResourceType).order_by(ResourceType.name.asc())
    res = await db.execute(stmt)
    return res.scalars().all()


@router.post("/resource-types", response_model=ResourceTypeOut, status_code=status.HTTP_201_CREATED)
async def create_resource_type(
    rt_in: ResourceTypeCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Create a new resource type (Admin only, audited)."""
    clean_name = rt_in.name.strip().lower()
    existing = await db.execute(select(ResourceType).where(ResourceType.name == clean_name))
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Resource type '{clean_name}' already exists."
        )

    new_rt = ResourceType(
        name=clean_name,
        description=rt_in.description,
        is_active=True
    )
    db.add(new_rt)
    await db.flush()

    await log_audit_event(
        db=db,
        action="create_resource_type",
        entity_type="resource_type",
        entity_id=str(new_rt.id),
        actor_id=current_user.id,
        after={"name": new_rt.name, "description": new_rt.description}
    )

    await db.commit()
    await db.refresh(new_rt)
    return new_rt


@router.put("/resource-types/{id}", response_model=ResourceTypeOut)
async def update_resource_type(
    id: uuid.UUID,
    rt_in: ResourceTypeUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Rename or update a resource type (Admin only, audited)."""
    res = await db.execute(select(ResourceType).where(ResourceType.id == id))
    rt = res.scalar_one_or_none()
    if not rt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource type not found.")

    before = {"name": rt.name, "description": rt.description, "is_active": rt.is_active}

    if rt_in.name is not None:
        clean_name = rt_in.name.strip().lower()
        if clean_name != rt.name:
            existing = await db.execute(select(ResourceType).where(ResourceType.name == clean_name))
            if existing.scalar_one_or_none():
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Resource type '{clean_name}' already exists."
                )
            rt.name = clean_name

    if rt_in.description is not None:
        rt.description = rt_in.description
    if rt_in.is_active is not None:
        rt.is_active = rt_in.is_active

    await log_audit_event(
        db=db,
        action="update_resource_type",
        entity_type="resource_type",
        entity_id=str(rt.id),
        actor_id=current_user.id,
        before=before,
        after={"name": rt.name, "description": rt.description, "is_active": rt.is_active}
    )

    await db.commit()
    await db.refresh(rt)
    return rt


@router.delete("/resource-types/{id}", response_model=ResourceTypeOut)
async def deactivate_resource_type(
    id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Deactivate a resource type (soft-delete, Admin only, audited)."""
    res = await db.execute(select(ResourceType).where(ResourceType.id == id))
    rt = res.scalar_one_or_none()
    if not rt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource type not found.")

    before_active = rt.is_active
    rt.is_active = False

    await log_audit_event(
        db=db,
        action="deactivate_resource_type",
        entity_type="resource_type",
        entity_id=str(rt.id),
        actor_id=current_user.id,
        before={"is_active": before_active},
        after={"is_active": False}
    )

    await db.commit()
    await db.refresh(rt)
    return rt


@router.post("/reset-demo-data")
async def reset_demo_data(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Safely re-run seed data in development or demo mode (Admin only, audited)."""
    if not (settings.ENVIRONMENT in ["development", "testing"] or settings.DEMO_MODE):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Resetting demo data is disabled in production unless DEMO_MODE=true."
        )

    from app.seed.seed import seed_database
    await seed_database()

    await log_audit_event(
        db=db,
        action="reset_demo_data",
        entity_type="system",
        entity_id="demo_seed",
        actor_id=current_user.id,
        before=None,
        after={"status": "reseeded"}
    )
    await db.commit()

    return {"message": "Demo data successfully re-seeded and restored."}
