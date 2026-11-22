from enum import Enum
from typing import Dict, List, Set


class Role(str, Enum):
    CITIZEN = "citizen"
    VOLUNTEER = "volunteer"
    COORDINATOR = "coordinator"
    ADMIN = "admin"


class ApprovalStatus(str, Enum):
    NOT_REQUIRED = "not_required"
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


class Permission(str, Enum):
    # Incidents
    INCIDENT_CREATE = "incident:create"
    INCIDENT_READ_OWN = "incident:read_own"
    INCIDENT_READ_ALL = "incident:read_all"
    INCIDENT_UPDATE = "incident:update"
    INCIDENT_VERIFY = "incident:verify"
    INCIDENT_CLOSE = "incident:close"

    # Tasks
    TASK_CREATE = "task:create"
    TASK_ASSIGN = "task:assign"
    TASK_READ_ALL = "task:read_all"
    TASK_READ_OWN = "task:read_own"
    TASK_ACCEPT = "task:accept"
    TASK_UPDATE_PROGRESS = "task:update_progress"
    TASK_CONFIRM = "task:confirm"

    # Resources
    RESOURCE_READ = "resource:read"
    RESOURCE_CREATE = "resource:create"
    RESOURCE_UPDATE = "resource:update"
    RESOURCE_DELETE = "resource:delete"

    # Volunteers
    VOLUNTEER_READ = "volunteer:read"
    VOLUNTEER_UPDATE_OWN = "volunteer:update_own"
    VOLUNTEER_APPROVE = "volunteer:approve"

    # Users
    USER_READ = "user:read"
    USER_CREATE = "user:create"
    USER_UPDATE_ROLE = "user:update_role"
    USER_DEACTIVATE = "user:deactivate"

    # Analytics
    ANALYTICS_READ = "analytics:read"
    ANALYTICS_EXPORT = "analytics:export"

    # System & Audit
    AUDIT_READ = "audit:read"
    SETTINGS_MANAGE = "settings:manage"

    # Personal
    NOTIFICATION_READ_OWN = "notification:read_own"
    PROFILE_UPDATE_OWN = "profile:update_own"


# Base Role to Permissions Mapping
ROLE_PERMISSIONS: Dict[Role, Set[Permission]] = {
    Role.CITIZEN: {
        Permission.INCIDENT_CREATE,
        Permission.INCIDENT_READ_OWN,
        Permission.NOTIFICATION_READ_OWN,
        Permission.PROFILE_UPDATE_OWN,
    },
    Role.VOLUNTEER: {
        Permission.INCIDENT_CREATE,
        Permission.INCIDENT_READ_OWN,
        Permission.TASK_READ_OWN,
        Permission.TASK_ACCEPT,
        Permission.TASK_UPDATE_PROGRESS,
        Permission.RESOURCE_READ,
        Permission.VOLUNTEER_UPDATE_OWN,
        Permission.NOTIFICATION_READ_OWN,
        Permission.PROFILE_UPDATE_OWN,
    },
    Role.COORDINATOR: {
        Permission.INCIDENT_CREATE,
        Permission.INCIDENT_READ_OWN,
        Permission.INCIDENT_READ_ALL,
        Permission.INCIDENT_UPDATE,
        Permission.INCIDENT_VERIFY,
        Permission.INCIDENT_CLOSE,
        Permission.TASK_CREATE,
        Permission.TASK_ASSIGN,
        Permission.TASK_READ_ALL,
        Permission.TASK_READ_OWN,
        Permission.TASK_CONFIRM,
        Permission.RESOURCE_READ,
        Permission.RESOURCE_CREATE,
        Permission.RESOURCE_UPDATE,
        Permission.RESOURCE_DELETE,
        Permission.VOLUNTEER_READ,
        Permission.ANALYTICS_READ,
        Permission.ANALYTICS_EXPORT,
        Permission.NOTIFICATION_READ_OWN,
        Permission.PROFILE_UPDATE_OWN,
    },
    Role.ADMIN: {
        Permission.INCIDENT_CREATE,
        Permission.INCIDENT_READ_OWN,
        Permission.INCIDENT_READ_ALL,
        Permission.INCIDENT_UPDATE,
        Permission.INCIDENT_VERIFY,
        Permission.INCIDENT_CLOSE,
        Permission.TASK_CREATE,
        Permission.TASK_ASSIGN,
        Permission.TASK_READ_ALL,
        Permission.TASK_READ_OWN,
        Permission.TASK_CONFIRM,
        Permission.RESOURCE_READ,
        Permission.RESOURCE_CREATE,
        Permission.RESOURCE_UPDATE,
        Permission.RESOURCE_DELETE,
        Permission.VOLUNTEER_READ,
        Permission.VOLUNTEER_APPROVE,
        Permission.USER_READ,
        Permission.USER_CREATE,
        Permission.USER_UPDATE_ROLE,
        Permission.USER_DEACTIVATE,
        Permission.ANALYTICS_READ,
        Permission.ANALYTICS_EXPORT,
        Permission.AUDIT_READ,
        Permission.SETTINGS_MANAGE,
        Permission.NOTIFICATION_READ_OWN,
        Permission.PROFILE_UPDATE_OWN,
    },
}

# Permissions granted to a volunteer whose status is NOT approved (e.g. pending or rejected)
UNAPPROVED_VOLUNTEER_PERMISSIONS: Set[Permission] = {
    Permission.PROFILE_UPDATE_OWN,
    Permission.NOTIFICATION_READ_OWN,
}


def get_effective_permissions(role: Role, approval_status: ApprovalStatus = ApprovalStatus.APPROVED) -> List[str]:
    """
    Compute effective permissions list for a given role and approval status.
    Volunteers that are not approved only receive basic profile/notification permissions.
    """
    if role == Role.VOLUNTEER and approval_status != ApprovalStatus.APPROVED:
        return sorted([p.value for p in UNAPPROVED_VOLUNTEER_PERMISSIONS])
    
    perms = ROLE_PERMISSIONS.get(role, set())
    return sorted([p.value for p in perms])


def has_permission(user_permissions: List[str], required_permission: str) -> bool:
    """Check if the permission is present."""
    return required_permission in user_permissions
