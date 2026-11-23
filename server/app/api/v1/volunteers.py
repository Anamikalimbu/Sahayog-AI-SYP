import uuid
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, or_
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_db, get_current_user
from app.core.rbac import require_coordinator_or_admin, require_volunteer
from app.models.user import User, RoleEnum, ApprovalStatusEnum
from app.models.volunteer import VolunteerProfile
from app.schemas.volunteer import VolunteerOut, VolunteerProfileUpdate
from app.schemas.user import UserOut

router = APIRouter(prefix="/volunteers", tags=["Volunteers"])


@router.get("", response_model=List[VolunteerOut])
async def list_volunteers(
    is_available: Optional[bool] = Query(None, description="Filter by availability"),
    skill: Optional[str] = Query(None, description="Filter by specific skill"),
    search: Optional[str] = Query(None, description="Search volunteer by name, email, or phone"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_coordinator_or_admin),
):
    query = (
        select(VolunteerProfile)
        .join(User, VolunteerProfile.user_id == User.id)
        .where(
            User.role == RoleEnum.VOLUNTEER,
            User.approval_status == ApprovalStatusEnum.APPROVED,
            User.is_active == True,
        )
        .options(selectinload(VolunteerProfile.user))
    )

    if is_available is not None:
        query = query.where(VolunteerProfile.is_available == is_available)

    if search:
        search_filter = f"%{search.strip()}%"
        query = query.where(
            or_(
                User.full_name.ilike(search_filter),
                User.email.ilike(search_filter),
                User.phone.ilike(search_filter),
            )
        )

    result = await db.execute(query)
    profiles = result.scalars().all()

    # In-memory filter for JSON skills array if requested
    if skill:
        skill_lower = skill.strip().lower()
        profiles = [p for p in profiles if any(skill_lower in s.lower() for s in (p.skills or []))]

    out_list = []
    for p in profiles:
        out_list.append(
            VolunteerOut(
                id=p.id,
                user_id=p.user_id,
                user=UserOut.model_validate(p.user),
                skills=p.skills or [],
                vehicle_type=p.vehicle_type,
                latitude=p.latitude,
                longitude=p.longitude,
                is_available=p.is_available,
                capacity_notes=p.capacity_notes,
                created_at=p.created_at,
                updated_at=p.updated_at,
            )
        )
    return out_list


@router.get("/me", response_model=VolunteerOut)
async def get_my_volunteer_profile(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_volunteer),
):
    result = await db.execute(
        select(VolunteerProfile)
        .where(VolunteerProfile.user_id == current_user.id)
        .options(selectinload(VolunteerProfile.user))
    )
    profile = result.scalar_one_or_none()

    if not profile:
        # Create default profile if not present yet
        profile = VolunteerProfile(
            user_id=current_user.id,
            skills=["First Aid", "Search & Rescue"],
            vehicle_type="Motorcycle",
            latitude=26.8378,
            longitude=87.1592,
            is_available=True,
            capacity_notes="Available for rapid deployment",
        )
        db.add(profile)
        await db.commit()
        await db.refresh(profile)
        # reload with user
        result = await db.execute(
            select(VolunteerProfile)
            .where(VolunteerProfile.id == profile.id)
            .options(selectinload(VolunteerProfile.user))
        )
        profile = result.scalar_one()

    return VolunteerOut(
        id=profile.id,
        user_id=profile.user_id,
        user=UserOut.model_validate(profile.user),
        skills=profile.skills or [],
        vehicle_type=profile.vehicle_type,
        latitude=profile.latitude,
        longitude=profile.longitude,
        is_available=profile.is_available,
        capacity_notes=profile.capacity_notes,
        created_at=profile.created_at,
        updated_at=profile.updated_at,
    )


@router.patch("/me", response_model=VolunteerOut)
async def update_my_volunteer_profile(
    profile_in: VolunteerProfileUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_volunteer),
):
    result = await db.execute(
        select(VolunteerProfile)
        .where(VolunteerProfile.user_id == current_user.id)
        .options(selectinload(VolunteerProfile.user))
    )
    profile = result.scalar_one_or_none()

    if not profile:
        profile = VolunteerProfile(user_id=current_user.id)
        db.add(profile)

    update_data = profile_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(profile, field, value)

    await db.commit()
    await db.refresh(profile)

    # ensure user relationship loaded
    result = await db.execute(
        select(VolunteerProfile)
        .where(VolunteerProfile.id == profile.id)
        .options(selectinload(VolunteerProfile.user))
    )
    profile = result.scalar_one()

    return VolunteerOut(
        id=profile.id,
        user_id=profile.user_id,
        user=UserOut.model_validate(profile.user),
        skills=profile.skills or [],
        vehicle_type=profile.vehicle_type,
        latitude=profile.latitude,
        longitude=profile.longitude,
        is_available=profile.is_available,
        capacity_notes=profile.capacity_notes,
        created_at=profile.created_at,
        updated_at=profile.updated_at,
    )


@router.get("/{user_id}", response_model=VolunteerOut)
async def get_volunteer_profile(
    user_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_coordinator_or_admin),
):
    result = await db.execute(
        select(VolunteerProfile)
        .where(VolunteerProfile.user_id == user_id)
        .options(selectinload(VolunteerProfile.user))
    )
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Volunteer profile not found")

    return VolunteerOut(
        id=profile.id,
        user_id=profile.user_id,
        user=UserOut.model_validate(profile.user),
        skills=profile.skills or [],
        vehicle_type=profile.vehicle_type,
        latitude=profile.latitude,
        longitude=profile.longitude,
        is_available=profile.is_available,
        capacity_notes=profile.capacity_notes,
        created_at=profile.created_at,
        updated_at=profile.updated_at,
    )
