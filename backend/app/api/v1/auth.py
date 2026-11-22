import hashlib
import uuid
from datetime import datetime, timedelta, timezone
from typing import List, Optional
from fastapi import APIRouter, Cookie, Depends, Header, HTTPException, Request, Response, status
from sqlalchemy import select, and_, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.deps import AuthError, get_current_user, verify_csrf
from app.core.permissions import (
    ApprovalStatus,
    Role,
    get_effective_permissions,
)
from app.core.security import (
    create_access_token,
    generate_csrf_token,
    generate_secure_token,
    hash_password,
    hash_token,
    run_dummy_hash,
    validate_password_policy,
    verify_password,
)
from app.db.session import get_db
from app.models.token import RefreshToken, EmailVerificationToken, PasswordResetToken, Invitation
from app.models.user import User, VolunteerProfile
from app.schemas.auth import (
    AuthMeResponse,
    LoginRequest,
    RegisterRequest,
    SessionRead,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    ChangePasswordRequest,
    AcceptInviteRequest,
    VerifyEmailRequest,
)
from app.schemas.user import ProfileUpdate
from app.services.audit import log_audit_event
from app.services.email import get_email_sender
from app.services.rate_limit import limiter

router = APIRouter()


def to_utc(dt: Optional[datetime]) -> Optional[datetime]:
    """Ensure datetime is offset-aware in UTC for safe comparisons across PostgreSQL and SQLite."""
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def set_auth_cookies(
    response: Response,
    access_token: str,
    refresh_token: str,
    csrf_token: str,
    remember: bool = False,
) -> None:
    """Set secure httpOnly cookies for access and refresh tokens and accessible CSRF token."""
    is_prod = settings.ENVIRONMENT.lower() == "production"
    refresh_days = settings.REFRESH_TOKEN_REMEMBER_DAYS if remember else settings.REFRESH_TOKEN_EXPIRE_DAYS
    refresh_max_age = refresh_days * 24 * 60 * 60 if remember else None

    # Access Token (httpOnly, 15 min)
    response.set_cookie(
        key="access_token",
        value=access_token,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        httponly=True,
        secure=is_prod,
        samesite="lax",
        path="/",
    )

    # Refresh Token (httpOnly, rotating)
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        max_age=refresh_max_age,
        httponly=True,
        secure=is_prod,
        samesite="lax",
        path="/",
    )

    # CSRF Token (readable by client script to send in X-CSRF-Token header)
    response.set_cookie(
        key="csrf_token",
        value=csrf_token,
        max_age=refresh_days * 24 * 60 * 60,
        httponly=False,
        secure=is_prod,
        samesite="lax",
        path="/",
    )


def clear_auth_cookies(response: Response) -> None:
    """Clear all authentication and CSRF cookies."""
    is_prod = settings.ENVIRONMENT.lower() == "production"
    for cookie_key in ["access_token", "refresh_token", "csrf_token"]:
        response.delete_cookie(
            key=cookie_key,
            path="/",
            httponly=cookie_key != "csrf_token",
            secure=is_prod,
            samesite="lax",
        )


@router.post(
    "/register",
    status_code=status.HTTP_201_CREATED,
    summary="Register a new citizen or volunteer",
)
@limiter.limit(settings.RATE_LIMIT_REGISTER)
async def register(
    request: Request,
    response: Response,
    payload: RegisterRequest,
    db: AsyncSession = Depends(get_db),
):
    # 1. Role Whitelist check (citizen or volunteer only; admin/coordinator forbidden)
    if payload.role not in ("citizen", "volunteer"):
        raise AuthError(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            code="role_not_allowed",
            message="Public registration is only permitted for Citizen and Volunteer roles.",
        )

    # 2. Password Policy check
    pwd_error = validate_password_policy(
        payload.password,
        email=payload.email,
        name=payload.full_name,
    )
    if pwd_error:
        raise AuthError(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            code="weak_password",
            message=pwd_error,
        )

    client_ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    normalized_email = payload.email.strip().lower()

    # 3. Check for existing email (no enumeration attack)
    existing_user_res = await db.execute(
        select(User).where(User.email == normalized_email)
    )
    existing_user = existing_user_res.scalars().first()

    email_sender = get_email_sender()

    if existing_user:
        # Send security notification without leaking account existence to caller
        await email_sender.send_email(
            to_email=normalized_email,
            subject="Sahayog AI: Registration Attempt with Existing Email",
            text_content=(
                f"Hello {existing_user.full_name},\n\n"
                "Someone attempted to create a new Sahayog AI account using this email address. "
                "If this was you, please sign in at http://localhost:3000/login or use 'Forgot Password'.\n\n"
                "If this was not you, your account remains secure and no action is required."
            ),
        )
        return {
            "message": "Registration received. If this email is eligible, your account has been created.",
            "role": payload.role,
            "status": "pending" if payload.role == "volunteer" else "not_required",
        }

    # 4. Create new user
    now = datetime.now(timezone.utc)
    user_id = uuid.uuid4()
    hashed_pwd = hash_password(payload.password)

    approval_status = (
        ApprovalStatus.PENDING if payload.role == "volunteer" else ApprovalStatus.NOT_REQUIRED
    )

    new_user = User(
        id=user_id,
        full_name=payload.full_name.strip(),
        email=normalized_email,
        password_hash=hashed_pwd,
        role=Role(payload.role),
        phone=payload.phone.strip() if payload.phone else None,
        preferred_language="en",
        is_active=True,
        approval_status=approval_status,
        email_verified_at=now if not settings.REQUIRE_EMAIL_VERIFICATION else None,
        token_version=1,
    )
    db.add(new_user)
    await db.flush()

    # 5. Create volunteer profile if volunteer
    if payload.role == "volunteer":
        vol_profile = VolunteerProfile(
            id=uuid.uuid4(),
            user_id=new_user.id,
            skills=payload.skills or [],
            vehicle_type=payload.vehicle_type,
            is_available=payload.is_available if payload.is_available is not None else True,
        )
        db.add(vol_profile)

    # 6. Audit log
    await log_audit_event(
        db=db,
        action="user_registered",
        target_type="user",
        target_id=new_user.id,
        actor_id=new_user.id,
        metadata={"role": payload.role, "approval_status": approval_status.value},
        ip=client_ip,
        user_agent=user_agent,
    )

    # 7. Auto-sign-in for citizens (if email verification not enforced)
    if payload.role == "citizen" and not settings.REQUIRE_EMAIL_VERIFICATION:
        raw_refresh_token = generate_secure_token(32)
        token_h = hash_token(raw_refresh_token)
        family_id = uuid.uuid4()
        expires_at = now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)

        refresh_entry = RefreshToken(
            id=uuid.uuid4(),
            user_id=new_user.id,
            family_id=family_id,
            token_hash=token_h,
            expires_at=expires_at,
            user_agent=user_agent[:255] if user_agent else None,
            ip=client_ip[:45] if client_ip else None,
            remember=False,
            last_used_at=now,
        )
        db.add(refresh_entry)

        access_token = create_access_token(
            user_id=str(new_user.id),
            role=new_user.role.value,
            token_version=new_user.token_version,
        )
        csrf_token = generate_csrf_token()
        set_auth_cookies(response, access_token, raw_refresh_token, csrf_token, remember=False)

    await db.commit()

    return {
        "message": "Account created successfully.",
        "role": payload.role,
        "status": approval_status.value,
    }


@router.post(
    "/login",
    summary="Authenticate with email & password and set httpOnly session cookies",
)
@limiter.limit(settings.RATE_LIMIT_LOGIN)
async def login(
    request: Request,
    response: Response,
    payload: LoginRequest,
    db: AsyncSession = Depends(get_db),
):
    normalized_email = payload.email.strip().lower()
    client_ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    now = datetime.now(timezone.utc)

    # Fetch user
    user_res = await db.execute(select(User).where(User.email == normalized_email))
    user = user_res.scalars().first()

    # Unknown user: run dummy hash to equalize timing against timing attacks
    if not user:
        run_dummy_hash()
        await log_audit_event(
            db=db,
            action="login_failed",
            target_type="user",
            metadata={"email": normalized_email, "reason": "user_not_found"},
            ip=client_ip,
            user_agent=user_agent,
        )
        await db.commit()
        raise AuthError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="invalid_credentials",
            message="Invalid email or password.",
        )

    # Account Lockout Check
    locked_dt = to_utc(user.locked_until)
    if locked_dt and locked_dt > now:
        remaining_seconds = int((locked_dt - now).total_seconds())
        remaining_minutes = max(1, remaining_seconds // 60)
        raise AuthError(
            status_code=status.HTTP_423_LOCKED,
            code="account_locked",
            message=f"Account is temporarily locked due to multiple failed login attempts. Please try again in {remaining_minutes} minute(s).",
        )

    # Verify Password
    is_valid, needs_rehash = verify_password(payload.password, user.password_hash)

    if not is_valid:
        user.failed_login_count += 1
        if user.failed_login_count >= 5:
            user.locked_until = now + timedelta(minutes=15)
            user.failed_login_count = 0  # Reset counter once locked
            await log_audit_event(
                db=db,
                action="account_lockout",
                target_type="user",
                target_id=user.id,
                actor_id=user.id,
                metadata={"reason": "5_consecutive_failed_logins", "locked_until": user.locked_until.isoformat()},
                ip=client_ip,
                user_agent=user_agent,
            )
            await db.commit()
            raise AuthError(
                status_code=status.HTTP_423_LOCKED,
                code="account_locked",
                message="Account locked due to 5 consecutive failed login attempts. Please try again in 15 minutes.",
            )

        await log_audit_event(
            db=db,
            action="login_failed",
            target_type="user",
            target_id=user.id,
            actor_id=user.id,
            metadata={"failed_attempt_count": user.failed_login_count},
            ip=client_ip,
            user_agent=user_agent,
        )
        await db.commit()
        raise AuthError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="invalid_credentials",
            message="Invalid email or password.",
        )

    # Correct password: check active & rejection status
    if not user.is_active:
        raise AuthError(
            status_code=status.HTTP_403_FORBIDDEN,
            code="account_deactivated",
            message="This account has been deactivated by an administrator.",
        )

    if user.approval_status == ApprovalStatus.REJECTED:
        raise AuthError(
            status_code=status.HTTP_403_FORBIDDEN,
            code="account_rejected",
            message="Your volunteer registration was not approved. Please contact coordinator support.",
        )

    # Reset failure counter & update last login
    user.failed_login_count = 0
    user.locked_until = None
    user.last_login_at = now

    # Transparent rehash if Argon2id parameters updated
    if needs_rehash:
        user.password_hash = hash_password(payload.password)

    # Issue Tokens
    refresh_days = settings.REFRESH_TOKEN_REMEMBER_DAYS if payload.remember else settings.REFRESH_TOKEN_EXPIRE_DAYS
    raw_refresh_token = generate_secure_token(32)
    token_h = hash_token(raw_refresh_token)
    family_id = uuid.uuid4()
    expires_at = now + timedelta(days=refresh_days)

    refresh_entry = RefreshToken(
        id=uuid.uuid4(),
        user_id=user.id,
        family_id=family_id,
        token_hash=token_h,
        expires_at=expires_at,
        user_agent=user_agent[:255] if user_agent else None,
        ip=client_ip[:45] if client_ip else None,
        remember=payload.remember,
        last_used_at=now,
    )
    db.add(refresh_entry)

    access_token = create_access_token(
        user_id=str(user.id),
        role=user.role.value,
        token_version=user.token_version,
    )
    csrf_token = generate_csrf_token()

    set_auth_cookies(response, access_token, raw_refresh_token, csrf_token, remember=payload.remember)

    await log_audit_event(
        db=db,
        action="login_success",
        target_type="user",
        target_id=user.id,
        actor_id=user.id,
        metadata={"remember": payload.remember, "role": user.role.value},
        ip=client_ip,
        user_agent=user_agent,
    )

    await db.commit()

    return {
        "message": "Login successful.",
        "user": {
            "id": str(user.id),
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role.value,
            "approval_status": user.approval_status.value,
        },
    }


@router.post(
    "/refresh",
    summary="Rotate refresh token and issue new short-lived access token",
)
async def refresh_tokens(
    request: Request,
    response: Response,
    refresh_token: Optional[str] = Cookie(None, alias="refresh_token"),
    db: AsyncSession = Depends(get_db),
):
    if not refresh_token:
        clear_auth_cookies(response)
        raise AuthError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="unauthorized",
            message="Refresh token missing.",
        )

    now = datetime.now(timezone.utc)
    token_h = hash_token(refresh_token)
    client_ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")

    res = await db.execute(select(RefreshToken).where(RefreshToken.token_hash == token_h))
    current_token_record = res.scalars().first()

    if not current_token_record:
        clear_auth_cookies(response)
        raise AuthError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="token_invalid",
            message="Invalid refresh token.",
        )

    # Theft Detection: If presented refresh token was already revoked, revoke the entire family!
    if current_token_record.revoked_at is not None:
        # Revoke all tokens in family
        await db.execute(
            update(RefreshToken)
            .where(RefreshToken.family_id == current_token_record.family_id)
            .values(revoked_at=now)
        )
        await log_audit_event(
            db=db,
            action="token_reuse_detected",
            target_type="refresh_token",
            target_id=current_token_record.id,
            actor_id=current_token_record.user_id,
            metadata={"family_id": str(current_token_record.family_id), "warning": "Possible token theft detected."},
            ip=client_ip,
            user_agent=user_agent,
        )
        await db.commit()
        clear_auth_cookies(response)
        raise AuthError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="token_theft_detected",
            message="Security alert: Token reuse detected. All active sessions have been revoked. Please sign in again.",
        )

    # Expiry Check
    token_exp = to_utc(current_token_record.expires_at)
    if token_exp and token_exp <= now:
        current_token_record.revoked_at = now
        await db.commit()
        clear_auth_cookies(response)
        raise AuthError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="token_expired",
            message="Refresh token expired. Please sign in again.",
        )

    # Fetch User
    user_res = await db.execute(select(User).where(User.id == current_token_record.user_id))
    user = user_res.scalars().first()
    if not user or not user.is_active:
        clear_auth_cookies(response)
        raise AuthError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="account_deactivated",
            message="Account is inactive.",
        )

    # Rotate Refresh Token
    new_raw_refresh_token = generate_secure_token(32)
    new_token_h = hash_token(new_raw_refresh_token)
    new_refresh_id = uuid.uuid4()

    # Revoke old token and link to replacement
    current_token_record.revoked_at = now
    current_token_record.replaced_by_id = new_refresh_id

    # Create new refresh token preserving family_id
    new_refresh_entry = RefreshToken(
        id=new_refresh_id,
        user_id=user.id,
        family_id=current_token_record.family_id,
        token_hash=new_token_h,
        expires_at=current_token_record.expires_at,  # preserve original expiry window
        user_agent=user_agent[:255] if user_agent else None,
        ip=client_ip[:45] if client_ip else None,
        remember=current_token_record.remember,
        last_used_at=now,
    )
    db.add(new_refresh_entry)

    # Create new access token
    new_access_token = create_access_token(
        user_id=str(user.id),
        role=user.role.value,
        token_version=user.token_version,
    )
    csrf_token = generate_csrf_token()

    set_auth_cookies(
        response,
        new_access_token,
        new_raw_refresh_token,
        csrf_token,
        remember=current_token_record.remember,
    )

    await db.commit()
    return {"message": "Session refreshed successfully."}


@router.post(
    "/logout",
    summary="Revoke current session and clear authentication cookies",
)
async def logout(
    request: Request,
    response: Response,
    refresh_token: Optional[str] = Cookie(None, alias="refresh_token"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    now = datetime.now(timezone.utc)
    client_ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")

    if refresh_token:
        token_h = hash_token(refresh_token)
        res = await db.execute(select(RefreshToken).where(RefreshToken.token_hash == token_h))
        record = res.scalars().first()
        if record and record.revoked_at is None:
            record.revoked_at = now

    await log_audit_event(
        db=db,
        action="logout",
        target_type="user",
        target_id=current_user.id,
        actor_id=current_user.id,
        ip=client_ip,
        user_agent=user_agent,
    )

    await db.commit()
    clear_auth_cookies(response)
    return {"message": "Signed out successfully."}


@router.post(
    "/logout-all",
    summary="Revoke all active sessions on every device",
)
async def logout_all(
    request: Request,
    response: Response,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    now = datetime.now(timezone.utc)
    client_ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")

    # Invalidate all refresh tokens
    await db.execute(
        update(RefreshToken)
        .where(and_(RefreshToken.user_id == current_user.id, RefreshToken.revoked_at.is_(None)))
        .values(revoked_at=now)
    )

    # Increment token_version to immediately revoke any active access tokens
    current_user.token_version += 1

    await log_audit_event(
        db=db,
        action="logout_all_sessions",
        target_type="user",
        target_id=current_user.id,
        actor_id=current_user.id,
        ip=client_ip,
        user_agent=user_agent,
    )

    await db.commit()
    clear_auth_cookies(response)
    return {"message": "All sessions have been revoked."}


@router.get(
    "/me",
    response_model=AuthMeResponse,
    summary="Get authenticated profile, role, and calculated permissions",
)
async def get_me(current_user: User = Depends(get_current_user)):
    perms = get_effective_permissions(current_user.role, current_user.approval_status)
    return AuthMeResponse(
        id=current_user.id,
        full_name=current_user.full_name,
        email=current_user.email,
        role=current_user.role,
        permissions=perms,
        approval_status=current_user.approval_status,
        preferred_language=current_user.preferred_language,
        is_active=current_user.is_active,
        phone=current_user.phone,
        department_id=current_user.department_id,
    )


@router.get(
    "/sessions",
    response_model=List[SessionRead],
    summary="List all active sessions for current user",
)
async def list_sessions(
    refresh_token: Optional[str] = Cookie(None, alias="refresh_token"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    now = datetime.now(timezone.utc)
    curr_token_hash = hash_token(refresh_token) if refresh_token else ""

    res = await db.execute(
        select(RefreshToken)
        .where(
            and_(
                RefreshToken.user_id == current_user.id,
                RefreshToken.revoked_at.is_(None),
                RefreshToken.expires_at > now,
            )
        )
        .order_by(RefreshToken.created_at.desc())
    )
    tokens = res.scalars().all()

    sessions = []
    for t in tokens:
        sessions.append(
            SessionRead(
                id=t.id,
                family_id=t.family_id,
                user_agent=t.user_agent,
                ip=t.ip,
                remember=t.remember,
                created_at=t.created_at,
                last_used_at=t.last_used_at,
                is_current=(t.token_hash == curr_token_hash),
            )
        )
    return sessions


@router.delete(
    "/sessions/{session_id}",
    summary="Revoke a specific session",
)
async def revoke_session(
    session_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    now = datetime.now(timezone.utc)
    res = await db.execute(
        select(RefreshToken).where(
            and_(
                RefreshToken.id == session_id,
                RefreshToken.user_id == current_user.id,
            )
        )
    )
    record = res.scalars().first()
    if not record:
        raise AuthError(status_code=404, code="not_found", message="Session not found.")

    record.revoked_at = now
    await db.commit()
    return {"message": "Session revoked."}


@router.post(
    "/forgot-password",
    summary="Request password reset link (anti-enumeration)",
)
async def forgot_password(
    request: Request,
    payload: ForgotPasswordRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Initiates password recovery. Anti-enumeration: returns identical message
    regardless of whether the email is registered.
    """
    normalized_email = payload.email.lower().strip()
    client_ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    now = datetime.now(timezone.utc)

    generic_msg = (
        "If this email is registered in our emergency coordination database, "
        "a password reset link has been dispatched."
    )

    res = await db.execute(select(User).where(User.email == normalized_email))
    user = res.scalars().first()

    raw_token = None
    reset_url = None

    if user and user.is_active:
        # Invalidate existing unused tokens for this user
        await db.execute(
            update(PasswordResetToken)
            .where(
                and_(
                    PasswordResetToken.user_id == user.id,
                    PasswordResetToken.used_at.is_(None),
                )
            )
            .values(used_at=now)
        )

        raw_token = generate_secure_token(32)
        token_h = hash_token(raw_token)
        expires_at = now + timedelta(minutes=settings.PASSWORD_RESET_EXPIRE_MINUTES)

        reset_record = PasswordResetToken(
            id=uuid.uuid4(),
            user_id=user.id,
            token_hash=token_h,
            expires_at=expires_at,
            ip=client_ip,
        )
        db.add(reset_record)

        await log_audit_event(
            db=db,
            action="password_reset_requested",
            target_type="user",
            target_id=user.id,
            actor_id=user.id,
            metadata={"email": normalized_email},
            ip=client_ip,
            user_agent=user_agent,
        )

        await db.commit()

        reset_url = f"{settings.FRONTEND_URL}/reset-password?token={raw_token}"
        email_sender = get_email_sender()
        await email_sender.send_email(
            to_email=user.email,
            subject="Sahayog AI: Password Reset Request",
            text_content=(
                f"Namaste {user.full_name},\n\n"
                f"A password reset request was received for your Sahayog AI account.\n"
                f"Please click the link below to set a new password:\n\n"
                f"{reset_url}\n\n"
                f"This link expires in {settings.PASSWORD_RESET_EXPIRE_MINUTES} minutes.\n"
                f"If you did not request this, please ignore this email or contact your coordinator."
            ),
        )

    return {
        "message": generic_msg,
        "reset_url": reset_url if settings.DEBUG else None,
    }


@router.post(
    "/reset-password",
    summary="Complete password reset using one-time token",
)
async def reset_password(
    request: Request,
    payload: ResetPasswordRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Verifies reset token, applies password policy, rotates hash, and revokes all active sessions.
    """
    now = datetime.now(timezone.utc)
    client_ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")

    if payload.new_password != payload.confirm_password:
        raise AuthError(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            code="password_mismatch",
            message="Passwords do not match.",
        )

    policy_err = validate_password_policy(payload.new_password)
    if policy_err:
        raise AuthError(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            code="weak_password",
            message=policy_err,
        )

    token_h = hash_token(payload.token)
    res = await db.execute(
        select(PasswordResetToken).where(PasswordResetToken.token_hash == token_h)
    )
    token_record = res.scalars().first()

    if (
        not token_record
        or token_record.used_at is not None
        or to_utc(token_record.expires_at) < now
    ):
        raise AuthError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="token_invalid",
            message="Password reset link is invalid or has expired. Please request a new one.",
        )

    user_res = await db.execute(select(User).where(User.id == token_record.user_id))
    user = user_res.scalars().first()
    if not user:
        raise AuthError(status_code=400, code="token_invalid", message="User not found.")

    # Update password and invalidate all sessions
    user.password_hash = hash_password(payload.new_password)
    user.token_version += 1
    user.failed_login_count = 0
    user.locked_until = None
    user.password_changed_at = now
    token_record.used_at = now

    await db.execute(
        update(RefreshToken)
        .where(and_(RefreshToken.user_id == user.id, RefreshToken.revoked_at.is_(None)))
        .values(revoked_at=now)
    )

    await log_audit_event(
        db=db,
        action="password_reset_completed",
        target_type="user",
        target_id=user.id,
        actor_id=user.id,
        ip=client_ip,
        user_agent=user_agent,
    )

    await db.commit()

    email_sender = get_email_sender()
    await email_sender.send_email(
        to_email=user.email,
        subject="Sahayog AI: Your Password Has Been Reset",
        text_content=(
            f"Namaste {user.full_name},\n\n"
            f"Your Sahayog AI account password was successfully reset on {now.strftime('%Y-%m-%d %H:%M:%S UTC')}.\n"
            f"All existing active sessions on other devices have been signed out for your security."
        ),
    )

    return {
        "message": "Password reset successfully. You may now log in with your new password."
    }


@router.post(
    "/change-password",
    summary="Change password while authenticated",
)
async def change_password(
    request: Request,
    payload: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    _csrf: None = Depends(verify_csrf),
    db: AsyncSession = Depends(get_db),
):
    """
    Allows authenticated user to change password after confirming current password.
    """
    now = datetime.now(timezone.utc)
    client_ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")

    if payload.new_password != payload.confirm_password:
        raise AuthError(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            code="password_mismatch",
            message="New passwords do not match.",
        )

    is_valid, _ = verify_password(payload.current_password, current_user.password_hash)
    if not is_valid:
        raise AuthError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="invalid_current_password",
            message="Current password is incorrect.",
        )

    if payload.new_password == payload.current_password:
        raise AuthError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="same_password",
            message="New password cannot be the same as your current password.",
        )

    policy_err = validate_password_policy(payload.new_password)
    if policy_err:
        raise AuthError(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            code="weak_password",
            message=policy_err,
        )

    current_user.password_hash = hash_password(payload.new_password)
    current_user.password_changed_at = now

    await log_audit_event(
        db=db,
        action="password_changed",
        target_type="user",
        target_id=current_user.id,
        actor_id=current_user.id,
        ip=client_ip,
        user_agent=user_agent,
    )

    await db.commit()
    return {"message": "Password changed successfully."}


@router.post(
    "/accept-invite",
    summary="Complete account setup from invitation",
)
async def accept_invitation(
    request: Request,
    payload: AcceptInviteRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Accept an administrator invitation and configure initial password.
    """
    now = datetime.now(timezone.utc)
    client_ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")

    if payload.password != payload.confirm_password:
        raise AuthError(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            code="password_mismatch",
            message="Passwords do not match.",
        )

    policy_err = validate_password_policy(payload.password)
    if policy_err:
        raise AuthError(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            code="weak_password",
            message=policy_err,
        )

    token_h = hash_token(payload.token)
    res = await db.execute(select(Invitation).where(Invitation.token_hash == token_h))
    invite = res.scalars().first()

    if not invite or invite.accepted_at is not None or to_utc(invite.expires_at) < now:
        raise AuthError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="token_invalid",
            message="Invitation link is invalid or has expired.",
        )

    # Check if user already exists
    user_res = await db.execute(select(User).where(User.email == invite.email))
    user = user_res.scalars().first()

    if user:
        user.password_hash = hash_password(payload.password)
        user.role = invite.role
        user.department_id = invite.department_id
        user.is_active = True
        user.email_verified_at = now
        if payload.full_name:
            user.full_name = payload.full_name
    else:
        user = User(
            id=uuid.uuid4(),
            email=invite.email,
            full_name=payload.full_name or invite.email.split("@")[0].capitalize(),
            password_hash=hash_password(payload.password),
            role=invite.role,
            approval_status=ApprovalStatus.APPROVED,
            department_id=invite.department_id,
            is_active=True,
            email_verified_at=now,
        )
        db.add(user)

    invite.accepted_at = now

    await log_audit_event(
        db=db,
        action="invitation_accepted",
        target_type="user",
        target_id=user.id,
        actor_id=user.id,
        metadata={"role": invite.role.value, "email": invite.email},
        ip=client_ip,
        user_agent=user_agent,
    )

    await db.commit()
    return {
        "message": "Account setup complete. You may now sign in.",
        "email": invite.email,
        "role": invite.role.value,
    }


@router.patch(
    "/profile",
    summary="Update authenticated user profile attributes",
)
async def update_profile(
    request: Request,
    payload: ProfileUpdate,
    current_user: User = Depends(get_current_user),
    _csrf: None = Depends(verify_csrf),
    db: AsyncSession = Depends(get_db),
):
    """
    Update own name, phone number, and preferred language.
    """
    client_ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")

    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        current_user.phone = payload.phone.strip()
    if payload.preferred_language is not None:
        current_user.preferred_language = payload.preferred_language

    await log_audit_event(
        db=db,
        action="profile_updated",
        target_type="user",
        target_id=current_user.id,
        actor_id=current_user.id,
        metadata={"preferred_language": current_user.preferred_language},
        ip=client_ip,
        user_agent=user_agent,
    )

    await db.commit()
    await db.refresh(current_user)

    perms = get_effective_permissions(current_user.role, current_user.approval_status)
    return AuthMeResponse(
        id=current_user.id,
        full_name=current_user.full_name,
        email=current_user.email,
        role=current_user.role,
        permissions=perms,
        approval_status=current_user.approval_status,
        preferred_language=current_user.preferred_language,
        is_active=current_user.is_active,
        phone=current_user.phone,
        department_id=current_user.department_id,
    )

