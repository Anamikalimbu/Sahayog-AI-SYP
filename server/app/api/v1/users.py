import uuid
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func, or_
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.core.rbac import require_admin, require_coordinator
from app.core.security import get_password_hash
from app.db.session import get_db
from app.models.user import User, RoleEnum, ApprovalStatusEnum
from app.schemas.user import UserCreate, UserUpdate, UserOut
from app.schemas.common import PaginatedResponse, MessageResponse
from app.services.audit import log_audit_event

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("", response_model=PaginatedResponse[UserOut])
async def list_users(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    role: Optional[RoleEnum] = None,
    approval_status: Optional[ApprovalStatusEnum] = None,
    is_active: Optional[bool] = None,
    q: Optional[str] = None,
    current_user: User = Depends(require_coordinator),
    db: AsyncSession = Depends(get_db)
):
    """List users with filtering and pagination (Admins and Coordinators)."""
    query = select(User)

    if role:
        query = query.where(User.role == role)
    if approval_status:
        query = query.where(User.approval_status == approval_status)
    if is_active is not None:
        query = query.where(User.is_active == is_active)
    if q:
        search = f"%{q.lower()}%"
        query = query.where(
            or_(
                func.lower(User.full_name).like(search),
                func.lower(User.email).like(search),
                func.lower(User.phone).like(search),
            )
        )

    # Count total
    count_query = select(func.count()).select_from(query.subquery())
    total_res = await db.execute(count_query)
    total = total_res.scalar_one()

    # Paginate and sort
    query = query.order_by(User.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)
    users = result.scalars().all()

    total_pages = (total + page_size - 1) // page_size if total > 0 else 1

    return PaginatedResponse(
        items=[UserOut.model_validate(u) for u in users],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages
    )


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def create_user_by_admin(
    user_in: UserCreate,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Administrator endpoint to provision users with any role."""
    existing = await db.execute(select(User).where(User.email == user_in.email.lower()))
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email address already exists."
        )

    # Admin created accounts are approved by default
    new_user = User(
        email=user_in.email.lower(),
        full_name=user_in.full_name,
        password_hash=get_password_hash(user_in.password),
        role=user_in.role,
        phone=user_in.phone,
        preferred_language=user_in.preferred_language or "en",
        is_active=True,
        approval_status=ApprovalStatusEnum.APPROVED,
        department_id=user_in.department_id,
    )
    db.add(new_user)
    await db.flush()

    await log_audit_event(
        db=db,
        action="user_created_by_admin",
        entity_type="user",
        entity_id=new_user.id,
        actor_id=current_user.id,
        after={"email": new_user.email, "role": new_user.role.value}
    )
    await db.commit()
    await db.refresh(new_user)

    return UserOut.model_validate(new_user)


@router.get("/{user_id}", response_model=UserOut)
async def get_user_by_id(
    user_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get user profile by ID (Admin, Coordinator, or the user themselves)."""
    if current_user.role not in [RoleEnum.ADMIN, RoleEnum.COORDINATOR] and current_user.id != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    return UserOut.model_validate(user)


@router.patch("/{user_id}", response_model=UserOut)
async def update_user(
    user_id: uuid.UUID,
    user_update: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update user profile. Non-admins may only update their own non-privileged fields."""
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    is_admin = current_user.role == RoleEnum.ADMIN
    is_self = current_user.id == user_id

    if not is_admin and not is_self:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    before_dict = {
        "full_name": user.full_name,
        "phone": user.phone,
        "preferred_language": user.preferred_language,
        "is_active": user.is_active,
        "role": user.role.value,
        "approval_status": user.approval_status.value,
    }

    # Self-updatable fields
    if user_update.full_name is not None:
        user.full_name = user_update.full_name
    if user_update.phone is not None:
        user.phone = user_update.phone
    if user_update.preferred_language is not None:
        user.preferred_language = user_update.preferred_language

    # Privileged fields: Admin only
    if is_admin:
        if user_update.is_active is not None:
            user.is_active = user_update.is_active
        if user_update.role is not None:
            user.role = user_update.role
        if user_update.approval_status is not None:
            user.approval_status = user_update.approval_status
        if user_update.department_id is not None:
            user.department_id = user_update.department_id

    await log_audit_event(
        db=db,
        action="user_updated",
        entity_type="user",
        entity_id=user.id,
        actor_id=current_user.id,
        before=before_dict,
        after={
            "full_name": user.full_name,
            "phone": user.phone,
            "preferred_language": user.preferred_language,
            "is_active": user.is_active,
            "role": user.role.value,
            "approval_status": user.approval_status.value,
        }
    )
    await db.commit()
    await db.refresh(user)

    return UserOut.model_validate(user)


@router.post("/{user_id}/approve", response_model=UserOut)
async def approve_volunteer(
    user_id: uuid.UUID,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Admin endpoint to approve a pending volunteer."""
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    if user.role != RoleEnum.VOLUNTEER:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only volunteer accounts require approval.")

    user.approval_status = ApprovalStatusEnum.APPROVED
    await log_audit_event(
        db=db,
        action="volunteer_approved",
        entity_type="user",
        entity_id=user.id,
        actor_id=current_user.id,
        after={"approval_status": "approved"}
    )
    await db.commit()
    await db.refresh(user)

    return UserOut.model_validate(user)


@router.post("/{user_id}/reject", response_model=UserOut)
async def reject_volunteer(
    user_id: uuid.UUID,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Admin endpoint to reject a pending volunteer."""
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    user.approval_status = ApprovalStatusEnum.REJECTED
    await log_audit_event(
        db=db,
        action="volunteer_rejected",
        entity_type="user",
        entity_id=user.id,
        actor_id=current_user.id,
        after={"approval_status": "rejected"}
    )
    await db.commit()
    await db.refresh(user)

    return UserOut.model_validate(user)
