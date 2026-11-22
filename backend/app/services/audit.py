import logging
from typing import Any, Dict, Optional, Union
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.audit import AuditLog

logger = logging.getLogger(__name__)

# Sensitive keys that must NEVER be written to the audit log
SENSITIVE_KEYS = {
    "password",
    "password_hash",
    "current_password",
    "new_password",
    "confirm_password",
    "token",
    "token_hash",
    "access_token",
    "refresh_token",
    "secret",
    "secret_key",
    "authorization",
    "cookie",
}


def sanitize_metadata(data: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    """Recursively strip any sensitive values from metadata before logging."""
    if not data or not isinstance(data, dict):
        return {}

    sanitized = {}
    for key, value in data.items():
        lowered_key = str(key).lower()
        if any(sensitive in lowered_key for sensitive in SENSITIVE_KEYS):
            sanitized[key] = "[REDACTED]"
        elif isinstance(value, dict):
            sanitized[key] = sanitize_metadata(value)
        elif isinstance(value, (list, tuple)):
            sanitized[key] = [
                sanitize_metadata(item) if isinstance(item, dict) else item
                for item in value
            ]
        else:
            sanitized[key] = value

    return sanitized


async def log_audit_event(
    db: AsyncSession,
    action: str,
    target_type: str,
    target_id: Optional[Union[str, UUID]] = None,
    actor_id: Optional[Union[str, UUID]] = None,
    metadata: Optional[Dict[str, Any]] = None,
    ip: Optional[str] = None,
    user_agent: Optional[str] = None,
) -> AuditLog:
    """
    Persist an immutable audit log entry.
    All metadata is sanitized to guarantee no credentials or tokens leak.
    """
    clean_metadata = sanitize_metadata(metadata)
    str_target_id = str(target_id) if target_id is not None else None
    uuid_actor_id = UUID(str(actor_id)) if actor_id is not None else None

    entry = AuditLog(
        actor_id=uuid_actor_id,
        action=action,
        target_type=target_type,
        target_id=str_target_id,
        metadata_=clean_metadata,
        ip=ip[:45] if ip else None,
        user_agent=user_agent[:255] if user_agent else None,
    )

    db.add(entry)
    # Note: caller will commit with unit of work or db.flush()
    await db.flush()
    logger.info(f"AUDIT: action={action} target={target_type}:{str_target_id} actor={uuid_actor_id}")
    return entry
