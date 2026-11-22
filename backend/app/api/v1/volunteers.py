import logging
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import get_current_user, require_permission
from app.core.permissions import ApprovalStatus, Permission, Role
from app.db.session import get_db
from app.models.user import User, VolunteerProfile
from app.schemas.volunteer import (
    VolunteerApprovalAction,
    VolunteerDetailRead,
    VolunteerProfileRead,
    VolunteerUpdateOwn,
)
from app.services.audit import log_audit_event
from app.services.email import get_email_sender

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get(
    "/pending",
    response_model=List[VolunteerDetailRead],
    summary="List pending volunteer registrations awaiting approval",
)
async def list_pending_volunteers(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permission.VOLUNTEER_APPROVE)),
):
    """
    Returns all volunteer accounts currently in PENDING approval state.
    Restricted to administrators.
    """
    stmt = (
        select(User)
        .options(selectinload(User.volunteer_profile))
        .where(
            User.role == Role.VOLUNTEER,
            User.approval_status == ApprovalStatus.PENDING,
        )
        .order_by(User.created_at.asc())
    )
    result = await db.execute(stmt)
    users = result.scalars().all()

    items = []
    for u in users:
        vp = u.volunteer_profile
        items.append(
            VolunteerDetailRead(
                id=vp.id if vp else u.id,
                user_id=u.id,
                full_name=u.full_name,
                email=u.email,
                phone=u.phone,
                approval_status=u.approval_status,
                skills=vp.skills if vp else [],
                vehicle_type=vp.vehicle_type if vp else None,
                is_available=vp.is_available if vp else True,
                created_at=u.created_at,
            )
        )
    return items


@router.post(
    "/{user_id}/approve",
    summary="Approve volunteer registration",
)
async def approve_volunteer(
    user_id: UUID,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permission.VOLUNTEER_APPROVE)),
):
    """
    Approves a pending volunteer account, enabling task assignments and dispatch.
    """
    stmt = (
        select(User)
        .options(selectinload(User.volunteer_profile))
        .where(User.id == user_id, User.role == Role.VOLUNTEER)
    )
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={
                "error": {
                    "code": "not_found",
                    "message": "Volunteer not found.",
                }
            },
        )

    user.approval_status = ApprovalStatus.APPROVED

    await log_audit_event(
        db=db,
        action="volunteer_approved",
        target_type="user",
        target_id=user.id,
        actor_id=current_user.id,
        metadata={"previous_status": "pending", "new_status": "approved"},
        ip=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )

    await db.commit()

    # Send notification email
    email_sender = get_email_sender()
    await email_sender.send_email(
        to_email=user.email,
        subject="Sahayog AI: Your Volunteer Application Has Been Approved",
        text_content=(
            f"Namaste {user.full_name},\n\n"
            f"We are pleased to inform you that your volunteer registration for Sahayog AI has been approved.\n"
            f"You may now log in to the Volunteer Portal to view crisis tasks, accept missions, and support relief efforts across Nepal.\n\n"
            f"Dhanyabad,\nSahayog AI Coordination Team"
        ),
    )

    return {
        "message": "Volunteer registration approved successfully.",
        "user_id": str(user.id),
        "status": "approved",
    }


@router.post(
    "/{user_id}/reject",
    summary="Reject volunteer registration",
)
async def reject_volunteer(
    user_id: UUID,
    payload: VolunteerApprovalAction,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permission.VOLUNTEER_APPROVE)),
):
    """
    Rejects a pending volunteer registration.
    """
    stmt = (
        select(User)
        .options(selectinload(User.volunteer_profile))
        .where(User.id == user_id, User.role == Role.VOLUNTEER)
    )
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={
                "error": {
                    "code": "not_found",
                    "message": "Volunteer not found.",
                }
            },
        )

    user.approval_status = ApprovalStatus.REJECTED

    await log_audit_event(
        db=db,
        action="volunteer_rejected",
        target_type="user",
        target_id=user.id,
        actor_id=current_user.id,
        metadata={"reason": payload.reason},
        ip=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )

    await db.commit()

    # Send notification email
    email_sender = get_email_sender()
    reason_note = f"\nReason: {payload.reason}" if payload.reason else ""
    await email_sender.send_email(
        to_email=user.email,
        subject="Sahayog AI: Volunteer Application Update",
        text_content=(
            f"Namaste {user.full_name},\n\n"
            f"Thank you for your interest in volunteering with Sahayog AI. After careful review, we are unable to approve your application at this time.{reason_note}\n\n"
            f"Dhanyabad,\nSahayog AI Coordination Team"
        ),
    )

    return {
        "message": "Volunteer registration rejected.",
        "user_id": str(user.id),
        "status": "rejected",
    }


@router.get(
    "",
    response_model=List[VolunteerDetailRead],
    summary="List all volunteers with filters",
)
async def list_volunteers(
    status_filter: Optional[ApprovalStatus] = Query(None, alias="status"),
    is_available: Optional[bool] = Query(None),
    skill: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permission.VOLUNTEER_READ)),
):
    """
    Lists volunteers across Nepal. Accessible to Coordinators and Admins.
    """
    stmt = (
        select(User)
        .options(selectinload(User.volunteer_profile))
        .where(User.role == Role.VOLUNTEER)
    )

    if status_filter:
        stmt = stmt.where(User.approval_status == status_filter)
    if search:
        search_pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            (User.full_name.ilike(search_pattern)) | (User.email.ilike(search_pattern))
        )

    stmt = stmt.order_by(User.created_at.desc())
    result = await db.execute(stmt)
    users = result.scalars().all()

    items = []
    for u in users:
        vp = u.volunteer_profile
        if is_available is not None:
            if not vp or vp.is_available != is_available:
                continue
        if skill:
            if not vp or not vp.skills:
                continue
            skills_lower = [s.lower() for s in vp.skills]
            if skill.lower() not in skills_lower:
                continue

        items.append(
            VolunteerDetailRead(
                id=vp.id if vp else u.id,
                user_id=u.id,
                full_name=u.full_name,
                email=u.email,
                phone=u.phone,
                approval_status=u.approval_status,
                skills=vp.skills if vp else [],
                vehicle_type=vp.vehicle_type if vp else None,
                is_available=vp.is_available if vp else True,
                created_at=u.created_at,
            )
        )
    return items


@router.patch(
    "/me",
    response_model=VolunteerProfileRead,
    summary="Update own volunteer profile (skills, availability, vehicle)",
)
async def update_my_volunteer_profile(
    payload: VolunteerUpdateOwn,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permission.VOLUNTEER_UPDATE_OWN)),
):
    """
    Allows an authenticated volunteer to update their own skills, vehicle, and availability status.
    """
    if current_user.role != Role.VOLUNTEER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "error": {
                    "code": "forbidden",
                    "message": "Only volunteers have a volunteer profile.",
                }
            },
        )

    stmt = select(VolunteerProfile).where(VolunteerProfile.user_id == current_user.id)
    result = await db.execute(stmt)
    profile = result.scalar_one_or_none()

    if not profile:
        profile = VolunteerProfile(
            user_id=current_user.id,
            skills=payload.skills if payload.skills is not None else [],
            vehicle_type=payload.vehicle_type,
            is_available=payload.is_available if payload.is_available is not None else True,
        )
        db.add(profile)
    else:
        if payload.skills is not None:
            profile.skills = payload.skills
        if payload.vehicle_type is not None:
            profile.vehicle_type = payload.vehicle_type
        if payload.is_available is not None:
            profile.is_available = payload.is_available

    await log_audit_event(
        db=db,
        action="volunteer_profile_updated",
        target_type="volunteer_profile",
        target_id=profile.id if profile.id else current_user.id,
        actor_id=current_user.id,
        metadata={
            "is_available": profile.is_available,
            "skills_count": len(profile.skills),
            "vehicle_type": profile.vehicle_type,
        },
        ip=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )

    await db.commit()
    await db.refresh(profile)
    return profile
