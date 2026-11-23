from typing import List, Union
from fastapi import Depends, HTTPException, status

from app.core.deps import get_current_user
from app.models.user import User, RoleEnum, ApprovalStatusEnum


class RoleChecker:
    def __init__(self, allowed_roles: List[RoleEnum], allow_pending_volunteer: bool = False):
        self.allowed_roles = allowed_roles
        self.allow_pending_volunteer = allow_pending_volunteer

    def __call__(self, user: User = Depends(get_current_user)) -> User:
        if user.role not in self.allowed_roles:
            role_names = ", ".join(r.value for r in self.allowed_roles)
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Requires one of roles: [{role_names}]. Current role: {user.role.value}"
            )

        # Check volunteer approval gate if applicable
        if (
            user.role == RoleEnum.VOLUNTEER
            and user.approval_status != ApprovalStatusEnum.APPROVED
            and not self.allow_pending_volunteer
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Volunteer account is pending administrator approval. Response task execution is restricted."
            )

        return user


# Convenience dependencies
require_admin = RoleChecker([RoleEnum.ADMIN])
require_coordinator = RoleChecker([RoleEnum.ADMIN, RoleEnum.COORDINATOR])
require_coordinator_or_admin = require_coordinator
require_volunteer = RoleChecker([RoleEnum.ADMIN, RoleEnum.COORDINATOR, RoleEnum.VOLUNTEER])
require_any_authenticated = RoleChecker([
    RoleEnum.ADMIN,
    RoleEnum.COORDINATOR,
    RoleEnum.VOLUNTEER,
    RoleEnum.CITIZEN
], allow_pending_volunteer=True)

# Relief Fund Specific RBAC Dependencies
require_fund_admin = require_admin
require_fund_coordinator = require_coordinator_or_admin


def require_roles(roles: List[Union[RoleEnum, str]], allow_pending_volunteer: bool = False):
    enum_roles = [RoleEnum(r) if isinstance(r, str) else r for r in roles]
    return RoleChecker(enum_roles, allow_pending_volunteer=allow_pending_volunteer)
