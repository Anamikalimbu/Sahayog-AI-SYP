import uuid
from datetime import datetime, timedelta, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy import select, and_, func, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.core.deps import AuthError, get_current_user, require_permission, can_access_incident
from app.core.permissions import Permission, Role
from app.db.session import get_db
from app.models.public import Incident
from app.models.token import RefreshToken, Invitation
from app.models.user import User, VolunteerProfile
from app.schemas.user import (
    UserRead,
    UserCreateInvite,
    UserUpdateRole,
    ProfileUpdate,
)
from app.services.audit import log_audit_event
from app.services.email import get_email_sender
from app.core.security import generate_secure_token, hash_token

router = APIRouter()


async def check_last_admin_constraint(db: AsyncSession, target_user: User) -> None:
    """Ensure an operation does not remove or demote the last remaining active administrator."""
    if target_user.role == Role.ADMIN and target_user.is_active:
        res = await db.execute(
            select(func.count(User.id)).where(
                and_(User.role == Role.ADMIN, User.is_active.is_(True))
            )
        )
        active_admin_count = res.scalar() or 0
        if active_admin_count <= 1:
            raise AuthError(
                status_code=status.HTTP_409_CONFLICT,
                code="last_admin",
                message="Cannot demote or deactivate the last remaining active administrator.",
            )


@router.get(
    "",
    response_model=List[UserRead],
    summary="List all users with search, role, and status filtering",
)
async def list_users(
    search: Optional[str] = Query(None),
    role: Optional[Role] = Query(None),
    is_active: Optional[bool] = Query(None),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(require_permission(Permission.USER_READ)),
    db: AsyncSession = Depends(get_db),
):
    query = select(User).options(selectinload(User.volunteer_profile))

    if search:
        search_filter = f"%{search.strip().lower()}%"
        query = query.where(
            (User.email.ilike(search_filter)) | (User.full_name.ilike(search_filter))
        )
    if role:
        query = query.where(User.role == role)
    if is_active is not None:
        query = query.where(User.is_active.is_(is_active))

    query = query.order_by(User.created_at.desc()).offset(offset).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    summary="Invite a new user with designated role (coordinator, admin, volunteer, citizen)",
)
async def invite_user(
    request: Request,
    payload: UserCreateInvite,
    current_user: User = Depends(require_permission(Permission.USER_CREATE)),
    db: AsyncSession = Depends(get_db),
):
    client_ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    normalized_email = payload.email.strip().lower()

    # Check existing user
    user_res = await db.execute(select(User).where(User.email == normalized_email))
    if user_res.scalars().first():
        raise AuthError(
            status_code=status.HTTP_409_CONFLICT,
            code="email_already_exists",
            message="A user with this email address is already registered in the system.",
        )

    # Invalidate prior pending invitations for this email
    now = datetime.now(timezone.utc)
    raw_invite_token = generate_secure_token(32)
    token_h = hash_token(raw_invite_token)
    expires_at = now + timedelta(hours=settings.INVITATION_EXPIRE_HOURS)

    invite = Invitation(
        id=uuid.uuid4(),
        email=normalized_email,
        role=payload.role,
        token_hash=token_h,
        invited_by=current_user.id,
        department_id=payload.department_id,
        expires_at=expires_at,
    )
    db.add(invite)

    # Audit log
    await log_audit_event(
        db=db,
        action="user_invited",
        target_type="invitation",
        target_id=invite.id,
        actor_id=current_user.id,
        metadata={"email": normalized_email, "role": payload.role.value},
        ip=client_ip,
        user_agent=user_agent,
    )

    # Send invitation email with link
    invite_url = f"{settings.FRONTEND_URL}/accept-invite?token={raw_invite_token}"
    email_sender = get_email_sender()
    await email_sender.send_email(
        to_email=normalized_email,
        subject="Invitation to join Sahayog AI Crisis Coordination Platform",
        text_content=(
            f"Hello {payload.full_name},\n\n"
            f"You have been invited by administrator {current_user.full_name} to join Sahayog AI as a {payload.role.value.capitalize()}.\n\n"
            f"Please click the link below to set up your password and access your dashboard:\n"
            f"{invite_url}\n\n"
            f"This link will expire in 72 hours."
        ),
    )

    await db.commit()
    return {
        "message": f"Invitation created and dispatched to {normalized_email}.",
        "invitation_id": str(invite.id),
        "invite_url": invite_url if settings.DEBUG else None,
    }


@router.patch(
    "/{user_id}/role",
    summary="Change user role (revokes sessions immediately)",
)
async def update_user_role(
    request: Request,
    user_id: uuid.UUID,
    payload: UserUpdateRole,
    current_user: User = Depends(require_permission(Permission.USER_UPDATE_ROLE)),
    db: AsyncSession = Depends(get_db),
):
    if current_user.id == user_id:
        raise AuthError(
            status_code=status.HTTP_409_CONFLICT,
            code="cannot_modify_self",
            message="Administrators cannot alter their own role.",
        )

    res = await db.execute(select(User).where(User.id == user_id))
    target_user = res.scalars().first()
    if not target_user:
        raise AuthError(status_code=404, code="not_found", message="User not found.")

    if target_user.role == payload.role:
        return {"message": "User already holds this role.", "role": target_user.role.value}

    # Last admin constraint
    if target_user.role == Role.ADMIN and payload.role != Role.ADMIN:
        await check_last_admin_constraint(db, target_user)

    old_role = target_user.role
    target_user.role = payload.role

    # Session invalidation & token version increment
    now = datetime.now(timezone.utc)
    target_user.token_version += 1
    await db.execute(
        update(RefreshToken)
        .where(and_(RefreshToken.user_id == target_user.id, RefreshToken.revoked_at.is_(None)))
        .values(revoked_at=now)
    )

    await log_audit_event(
        db=db,
        action="role_updated",
        target_type="user",
        target_id=target_user.id,
        actor_id=current_user.id,
        metadata={"old_role": old_role.value, "new_role": payload.role.value},
        ip=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )

    await db.commit()
    return {"message": f"Role updated to {payload.role.value}.", "role": payload.role.value}


@router.post(
    "/{user_id}/deactivate",
    summary="Deactivate user account and revoke all sessions",
)
async def deactivate_user(
    request: Request,
    user_id: uuid.UUID,
    current_user: User = Depends(require_permission(Permission.USER_DEACTIVATE)),
    db: AsyncSession = Depends(get_db),
):
    if current_user.id == user_id:
        raise AuthError(
            status_code=status.HTTP_409_CONFLICT,
            code="cannot_modify_self",
            message="Administrators cannot deactivate their own account.",
        )

    res = await db.execute(select(User).where(User.id == user_id))
    target_user = res.scalars().first()
    if not target_user:
        raise AuthError(status_code=404, code="not_found", message="User not found.")

    await check_last_admin_constraint(db, target_user)

    now = datetime.now(timezone.utc)
    target_user.is_active = False
    target_user.token_version += 1

    await db.execute(
        update(RefreshToken)
        .where(and_(RefreshToken.user_id == target_user.id, RefreshToken.revoked_at.is_(None)))
        .values(revoked_at=now)
    )

    await log_audit_event(
        db=db,
        action="user_deactivated",
        target_type="user",
        target_id=target_user.id,
        actor_id=current_user.id,
        ip=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )

    await db.commit()
    return {"message": "User account deactivated."}


@router.post(
    "/{user_id}/reactivate",
    summary="Reactivate a deactivated user account",
)
async def reactivate_user(
    request: Request,
    user_id: uuid.UUID,
    current_user: User = Depends(require_permission(Permission.USER_DEACTIVATE)),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(select(User).where(User.id == user_id))
    target_user = res.scalars().first()
    if not target_user:
        raise AuthError(status_code=404, code="not_found", message="User not found.")

    target_user.is_active = True

    await log_audit_event(
        db=db,
        action="user_reactivated",
        target_type="user",
        target_id=target_user.id,
        actor_id=current_user.id,
        ip=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )

    await db.commit()
    return {"message": "User account reactivated."}


@router.post(
    "/{user_id}/unlock",
    summary="Reset failed login counter and unlock an account",
)
async def unlock_user(
    request: Request,
    user_id: uuid.UUID,
    current_user: User = Depends(require_permission(Permission.USER_DEACTIVATE)),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(select(User).where(User.id == user_id))
    target_user = res.scalars().first()
    if not target_user:
        raise AuthError(status_code=404, code="not_found", message="User not found.")

    target_user.failed_login_count = 0
    target_user.locked_until = None

    await log_audit_event(
        db=db,
        action="user_unlocked",
        target_type="user",
        target_id=target_user.id,
        actor_id=current_user.id,
        ip=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )

    await db.commit()
    return {"message": "User account unlocked successfully."}


@router.post(
    "/{user_id}/force-logout",
    summary="Revoke all active sessions for a specific user",
)
async def force_logout_user(
    request: Request,
    user_id: uuid.UUID,
    current_user: User = Depends(require_permission(Permission.USER_DEACTIVATE)),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(select(User).where(User.id == user_id))
    target_user = res.scalars().first()
    if not target_user:
        raise AuthError(status_code=404, code="not_found", message="User not found.")

    now = datetime.now(timezone.utc)
    target_user.token_version += 1
    await db.execute(
        update(RefreshToken)
        .where(and_(RefreshToken.user_id == target_user.id, RefreshToken.revoked_at.is_(None)))
        .values(revoked_at=now)
    )

    await log_audit_event(
        db=db,
        action="force_logout",
        target_type="user",
        target_id=target_user.id,
        actor_id=current_user.id,
        ip=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )

    await db.commit()
    return {"message": "All sessions for this user have been terminated."}


@router.get(
    "/incidents/{incident_id}",
    summary="Object-level access demonstration: View private incident details",
)
async def get_private_incident(
    incident_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Object-level access check:
    - Admins and Coordinators can view all incidents.
    - Citizens can view only incidents they created.
    - If another user's private incident is requested by a citizen, return 404 (not 403) to prevent discovery.
    """
    res = await db.execute(select(Incident).where(Incident.id == incident_id))
    incident = res.scalars().first()

    if not incident:
        raise AuthError(status_code=404, code="not_found", message="Incident not found.")

    if not can_access_incident(current_user, incident.reporter_id):
        # Return 404 to avoid leaking existence
        raise AuthError(status_code=404, code="not_found", message="Incident not found.")

    return {
        "id": str(incident.id),
        "crisis_type": incident.crisis_type,
        "district": incident.district,
        "status": incident.status,
        "severity_label": incident.severity_label,
        "latitude": incident.latitude,
        "longitude": incident.longitude,
        "reporter_id": str(incident.reporter_id) if incident.reporter_id else None,
        "created_at": incident.created_at,
    }
