from typing import Callable, List, Optional, Union
from uuid import UUID
from fastapi import Cookie, Depends, Header, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.config import settings
from app.core.permissions import (
    Permission,
    Role,
    get_effective_permissions,
    has_permission,
)
from app.core.security import decode_access_token, verify_csrf_token
from app.db.session import get_db
from app.models.user import User


class AuthError(HTTPException):
    def __init__(self, status_code: int, code: str, message: str):
        super().__init__(
            status_code=status_code,
            detail={"error": {"code": code, "message": message}},
        )


async def get_current_user(
    request: Request,
    db: AsyncSession = Depends(get_db),
    access_token: Optional[str] = Cookie(None, alias="access_token"),
    authorization: Optional[str] = Header(None),
) -> User:
    """
    Extract and authenticate current user from httpOnly cookie or Authorization header.
    Validates token version, user active status, and lockout.
    """
    token = None
    if access_token:
        token = access_token
    elif authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ")[1]

    if not token:
        raise AuthError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="unauthorized",
            message="Authentication credentials were not provided.",
        )

    try:
        payload = decode_access_token(token)
    except Exception:
        raise AuthError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="token_invalid",
            message="Authentication token is invalid or expired.",
        )

    if payload.get("type") != "access":
        raise AuthError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="token_invalid",
            message="Invalid token type.",
        )

    user_id_str = payload.get("sub")
    if not user_id_str:
        raise AuthError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="token_invalid",
            message="Token payload is missing subject.",
        )

    try:
        user_uuid = UUID(user_id_str)
    except ValueError:
        raise AuthError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="token_invalid",
            message="Invalid user identifier.",
        )

    result = await db.execute(select(User).where(User.id == user_uuid))
    user = result.scalars().first()

    if not user:
        raise AuthError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="unauthorized",
            message="User account no longer exists.",
        )

    # Immediate session revocation check via token_version
    token_version = payload.get("token_version")
    if token_version is None or token_version != user.token_version:
        raise AuthError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="token_expired",
            message="Session has been revoked. Please sign in again.",
        )

    # Account deactivation check
    if not user.is_active:
        raise AuthError(
            status_code=status.HTTP_403_FORBIDDEN,
            code="account_deactivated",
            message="This account has been deactivated by an administrator.",
        )

    return user


def require_permission(required_perm: Union[str, Permission]) -> Callable:
    """Dependency factory checking that the user possesses a specific permission."""
    perm_str = required_perm.value if isinstance(required_perm, Permission) else required_perm

    async def permission_checker(current_user: User = Depends(get_current_user)) -> User:
        user_perms = get_effective_permissions(current_user.role, current_user.approval_status)
        if not has_permission(user_perms, perm_str):
            raise AuthError(
                status_code=status.HTTP_403_FORBIDDEN,
                code="forbidden",
                message=f"Access denied: permission '{perm_str}' required.",
            )
        return current_user

    return permission_checker


def require_any(*required_perms: Union[str, Permission]) -> Callable:
    """Dependency factory checking that the user possesses at least one of the specified permissions."""
    perm_strings = [p.value if isinstance(p, Permission) else p for p in required_perms]

    async def any_permission_checker(current_user: User = Depends(get_current_user)) -> User:
        user_perms = get_effective_permissions(current_user.role, current_user.approval_status)
        if not any(p in user_perms for p in perm_strings):
            raise AuthError(
                status_code=status.HTTP_403_FORBIDDEN,
                code="forbidden",
                message="Access denied: required permission missing.",
            )
        return current_user

    return any_permission_checker


# Object-level access policies
def can_access_incident(user: User, reporter_id: Optional[UUID]) -> bool:
    """
    Object-level access check for incidents:
    - Admins and Coordinators can view all incidents.
    - Citizens can view only incidents they submitted.
    """
    if user.role in (Role.ADMIN, Role.COORDINATOR):
        return True
    if reporter_id and user.id == reporter_id:
        return True
    return False


async def verify_csrf(
    request: Request,
    csrf_token: Optional[str] = Cookie(None, alias="csrf_token"),
    x_csrf_token: Optional[str] = Header(None, alias="X-CSRF-Token"),
) -> None:
    """
    Double-submit cookie CSRF validation for state-changing HTTP methods.
    """
    if request.method in ("POST", "PUT", "PATCH", "DELETE"):
        # If csrf_token cookie is present on authenticated browser session, require matching header
        if csrf_token:
            if not x_csrf_token or not verify_csrf_token(csrf_token, x_csrf_token):
                raise AuthError(
                    status_code=status.HTTP_403_FORBIDDEN,
                    code="csrf_invalid",
                    message="CSRF validation failed. Please refresh and try again.",
                )
