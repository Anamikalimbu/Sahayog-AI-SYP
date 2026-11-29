import uuid
import time
from collections import defaultdict
from datetime import datetime, timezone, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.security import (
    get_password_hash,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token,
)
from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.user import User, RoleEnum, ApprovalStatusEnum
from app.schemas.auth import (
    LoginRequest,
    DemoLoginRequest,
    TokenResponse,
    RefreshRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    GoogleAuthRequest,
)
from app.schemas.user import UserCreate, UserOut
from app.schemas.common import MessageResponse
from app.services.audit import log_audit_event
from app.services.notifications.dispatcher import dispatch_notification

router = APIRouter(prefix="/auth", tags=["Authentication"])


def set_auth_cookies(response: Response, access_token: str, refresh_token: str, remember_me: bool = False):
    """Set secure httpOnly cookies for access and refresh tokens."""
    cookie_kwargs = {
        "httponly": True,
        "samesite": "lax",
        "secure": settings.ENVIRONMENT == "production",
        "path": "/",
    }
    access_max_age = settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    refresh_max_age = (settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400) if remember_me else (settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400)

    response.set_cookie(
        key="access_token",
        value=f"Bearer {access_token}",
        max_age=access_max_age,
        **cookie_kwargs
    )
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        max_age=refresh_max_age,
        **cookie_kwargs
    )


def clear_auth_cookies(response: Response):
    """Clear session cookies on logout."""
    for cookie_name in ["access_token", "refresh_token"]:
        response.delete_cookie(
            key=cookie_name,
            path="/",
            httponly=True,
            samesite="lax",
            secure=settings.ENVIRONMENT == "production"
        )


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register(
    user_in: UserCreate,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db)
):
    """Self-registration endpoint for citizens and volunteers."""
    # Enforce role restriction per ADR-003
    if user_in.role not in [RoleEnum.CITIZEN, RoleEnum.VOLUNTEER]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Public self-registration is permitted for Citizen and Volunteer roles only. "
                   "Coordinator and Admin accounts must be provisioned by an administrator."
        )

    # Check for existing email
    existing = await db.execute(select(User).where(User.email == user_in.email.lower()))
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email address already exists."
        )

    # Volunteers require approval unless auto_approve_volunteers is enabled; citizens are approved immediately
    from app.models.settings import get_system_setting
    auto_approve = await get_system_setting(db, "auto_approve_volunteers", default=False)
    if user_in.role == RoleEnum.VOLUNTEER:
        approval_status = ApprovalStatusEnum.APPROVED if auto_approve else ApprovalStatusEnum.PENDING
    else:
        approval_status = ApprovalStatusEnum.APPROVED

    new_user = User(
        email=user_in.email.lower(),
        full_name=user_in.full_name,
        password_hash=get_password_hash(user_in.password),
        role=user_in.role,
        phone=user_in.phone,
        preferred_language=user_in.preferred_language or "en",
        is_active=True,
        approval_status=approval_status,
        department_id=user_in.department_id,
        last_login_at=datetime.now(timezone.utc),
    )
    db.add(new_user)
    await db.flush()

    # Log audit event
    client_ip = request.client.host if request.client else None
    await log_audit_event(
        db=db,
        action="user_registered",
        entity_type="user",
        entity_id=new_user.id,
        actor_id=new_user.id,
        after={"email": new_user.email, "role": new_user.role.value, "approval_status": new_user.approval_status.value},
        ip=client_ip
    )

    # Initial safety & preparedness notification
    await dispatch_notification(
        db=db,
        user_id=new_user.id,
        type="weather_alert",
        title="Welcome to Sahayog AI Crisis Network",
        body="Your account is active. You can report emergencies, monitor community alerts, and request relief aid.",
        link="/citizen" if new_user.role == RoleEnum.CITIZEN else f"/{new_user.role.value}"
    )

    await db.commit()
    await db.refresh(new_user)

    # Issue tokens
    access_token = create_access_token(subject=str(new_user.id), role=new_user.role.value)
    refresh_token = create_refresh_token(subject=str(new_user.id))
    set_auth_cookies(response, access_token, refresh_token)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=UserOut.model_validate(new_user)
    )


@router.post("/login", response_model=TokenResponse)
async def login(
    credentials: LoginRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db)
):
    """Authenticate with email and password, setting httpOnly cookies and returning tokens."""
    client_ip = request.client.host if request.client else None

    result = await db.execute(select(User).where(User.email == credentials.email.lower()))
    user = result.scalar_one_or_none()

    if not user or not verify_password(credentials.password, user.password_hash):
        # Audit login failure
        await log_audit_event(
            db=db,
            action="login_failed",
            entity_type="auth",
            entity_id=credentials.email.lower(),
            actor_id=user.id if user else None,
            before={"attempted_email": credentials.email.lower()},
            ip=client_ip
        )
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been deactivated. Please contact support."
        )

    # Update last login
    user.last_login_at = datetime.now(timezone.utc)
    await log_audit_event(
        db=db,
        action="login_success",
        entity_type="user",
        entity_id=user.id,
        actor_id=user.id,
        ip=client_ip
    )
    await db.commit()
    await db.refresh(user)

    # Generate tokens
    access_token = create_access_token(subject=str(user.id), role=user.role.value)
    refresh_token = create_refresh_token(subject=str(user.id))
    set_auth_cookies(response, access_token, refresh_token, remember_me=credentials.remember_me)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=UserOut.model_validate(user)
    )


@router.post("/google", response_model=TokenResponse)
async def google_auth(
    payload: GoogleAuthRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db)
):
    """Authenticate or auto-register a citizen user with their Google / Gmail account."""
    client_ip = request.client.host if request.client else None
    email_clean = payload.email.strip().lower()

    result = await db.execute(select(User).where(User.email == email_clean))
    user = result.scalar_one_or_none()

    if user:
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your account has been deactivated. Please contact support."
            )
        user.last_login_at = datetime.now(timezone.utc)
        await log_audit_event(
            db=db,
            action="login_google_success",
            entity_type="user",
            entity_id=user.id,
            actor_id=user.id,
            ip=client_ip
        )
        await db.commit()
        await db.refresh(user)
    else:
        # Auto-provision new Citizen account
        name_fallback = email_clean.split("@")[0].replace(".", " ").replace("_", " ").title()
        full_name = (payload.full_name or name_fallback).strip()
        import secrets
        random_pwd = secrets.token_urlsafe(24) + "A1!"

        user = User(
            email=email_clean,
            full_name=full_name,
            password_hash=get_password_hash(random_pwd),
            role=RoleEnum.CITIZEN,
            preferred_language="en",
            is_active=True,
            approval_status=ApprovalStatusEnum.APPROVED,
            last_login_at=datetime.now(timezone.utc),
        )
        db.add(user)
        await db.flush()

        await log_audit_event(
            db=db,
            action="user_registered_google",
            entity_type="user",
            entity_id=user.id,
            actor_id=user.id,
            after={"email": user.email, "role": user.role.value, "provider": "google"},
            ip=client_ip
        )

        # Initial welcome notification for new Google citizen
        await dispatch_notification(
            db=db,
            user_id=user.id,
            type="weather_alert",
            title="Welcome to Sahayog AI Crisis Network",
            body="Your Google account is connected. You can report incidents, monitor alerts, and access community resources anytime.",
            link="/citizen"
        )

        await db.commit()
        await db.refresh(user)

    access_token = create_access_token(subject=str(user.id), role=user.role.value)
    refresh_token = create_refresh_token(subject=str(user.id))
    set_auth_cookies(response, access_token, refresh_token, remember_me=True)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=UserOut.model_validate(user)
    )


@router.post("/refresh", response_model=TokenResponse)
async def refresh_tokens(
    payload: RefreshRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db)
):
    """Refresh an access token using a valid refresh token."""
    token = payload.refresh_token or request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token missing.",
        )

    decoded = decode_token(token)
    if not decoded or decoded.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token.",
        )

    user_id_str = decoded.get("sub")
    try:
        user_uuid = uuid.UUID(user_id_str)
    except (ValueError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token subject.",
        )

    result = await db.execute(select(User).where(User.id == user_uuid))
    user = result.scalar_one_or_none()

    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive.",
        )

    # Issue rotated tokens
    new_access_token = create_access_token(subject=str(user.id), role=user.role.value)
    new_refresh_token = create_refresh_token(subject=str(user.id))
    set_auth_cookies(response, new_access_token, new_refresh_token)

    return TokenResponse(
        access_token=new_access_token,
        refresh_token=new_refresh_token,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=UserOut.model_validate(user)
    )


@router.post("/logout", response_model=MessageResponse)
async def logout(response: Response):
    """Clear authentication session and cookies."""
    clear_auth_cookies(response)
    return MessageResponse(message="Logged out successfully.")


@router.get("/me", response_model=UserOut)
async def get_current_user_profile(
    current_user: User = Depends(get_current_user)
):
    """Get the currently logged-in user's profile."""
    return current_user


@router.post("/forgot-password", response_model=MessageResponse)
async def forgot_password(
    data: ForgotPasswordRequest,
    db: AsyncSession = Depends(get_db)
):
    """Request a password reset link (logs token to console in development)."""
    result = await db.execute(select(User).where(User.email == data.email.lower()))
    user = result.scalar_one_or_none()

    # Always return a generic message to prevent email enumeration
    if user:
        reset_token = create_access_token(
            subject=str(user.id),
            role=user.role.value,
            expires_delta=timedelta(hours=1)
        )
        print(f"\n[DEV MAIL STUB] Password reset token for {user.email}:\n{reset_token}\n")

    return MessageResponse(
        message="If an account exists with this email, a password reset link has been dispatched."
    )


@router.post("/reset-password", response_model=MessageResponse)
async def reset_password(
    data: ResetPasswordRequest,
    db: AsyncSession = Depends(get_db)
):
    """Reset password using a valid reset token."""
    decoded = decode_token(data.token)
    if not decoded:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password reset token is invalid or expired."
        )

    user_id_str = decoded.get("sub")
    try:
        user_uuid = uuid.UUID(user_id_str)
    except (ValueError, TypeError):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid token subject.")

    result = await db.execute(select(User).where(User.id == user_uuid))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    user.password_hash = get_password_hash(data.new_password)
    await log_audit_event(
        db=db,
        action="password_reset",
        entity_type="user",
        entity_id=user.id,
        actor_id=user.id
    )
    await db.commit()

    return MessageResponse(message="Password has been successfully reset. Please log in.")


# Guided Demo Mode Seed Accounts & Rate Limiting
DEMO_SEEDED_ACCOUNTS = {
    "citizen": "citizen@sahayog.test",
    "volunteer": "volunteer@sahayog.test",
    "coordinator": "coordinator@sahayog.test",
    "admin": "admin@sahayog.test",
}

_DEMO_LOGIN_ATTEMPTS = defaultdict(list)
DEMO_RATE_LIMIT_WINDOW = 60
DEMO_MAX_REQUESTS_PER_MIN = 30


def check_demo_rate_limit(request: Request):
    client_ip = request.client.host if request.client else "127.0.0.1"
    now = time.time()
    timestamps = [ts for ts in _DEMO_LOGIN_ATTEMPTS[client_ip] if now - ts < DEMO_RATE_LIMIT_WINDOW]
    if len(timestamps) >= DEMO_MAX_REQUESTS_PER_MIN:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many demo login requests from this device. Please wait a moment."
        )
    timestamps.append(now)
    _DEMO_LOGIN_ATTEMPTS[client_ip] = timestamps
    return client_ip


@router.post("/demo-login", response_model=TokenResponse)
async def demo_login(
    payload: DemoLoginRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db)
):
    """One-click authentication as a seeded demo account for guided walkthrough mode.
    Only permitted when ENVIRONMENT=development or DEMO_MODE=true.
    """
    client_ip = check_demo_rate_limit(request)

    if not (settings.ENVIRONMENT in ["development", "testing"] or settings.DEMO_MODE):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Guided demo login is disabled in production unless DEMO_MODE=true."
        )

    role_key = payload.role.lower().strip()
    if role_key not in DEMO_SEEDED_ACCOUNTS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid demo role '{payload.role}'. Must be one of: {list(DEMO_SEEDED_ACCOUNTS.keys())}"
        )

    target_email = DEMO_SEEDED_ACCOUNTS[role_key]
    stmt = select(User).where(User.email == target_email)
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Seeded demo account for '{role_key}' ({target_email}) not found. Please run database seed."
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Demo account is currently deactivated."
        )

    user.last_login_at = datetime.now(timezone.utc)
    await log_audit_event(
        db=db,
        action="demo_login",
        entity_type="user",
        entity_id=user.id,
        actor_id=user.id,
        after={"demo_role": role_key, "email": target_email},
        ip=client_ip
    )
    await db.commit()
    await db.refresh(user)

    access_token = create_access_token(subject=str(user.id), role=user.role.value)
    refresh_token = create_refresh_token(subject=str(user.id))
    set_auth_cookies(response, access_token, refresh_token, remember_me=True)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=UserOut.model_validate(user)
    )
