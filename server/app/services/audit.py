import uuid
from typing import Optional, Dict, Any, Union
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.audit import AuditLog


async def log_audit_event(
    db: AsyncSession,
    action: str,
    entity_type: str,
    entity_id: Optional[Union[str, uuid.UUID]] = None,
    actor_id: Optional[Union[str, uuid.UUID]] = None,
    before: Optional[Dict[str, Any]] = None,
    after: Optional[Dict[str, Any]] = None,
    ip: Optional[str] = None
) -> AuditLog:
    """Create an append-only audit log entry."""
    actor_uuid = None
    if actor_id:
        actor_uuid = uuid.UUID(str(actor_id)) if not isinstance(actor_id, uuid.UUID) else actor_id

    entry = AuditLog(
        actor_id=actor_uuid,
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id) if entity_id else None,
        before=before,
        after=after,
        ip=ip
    )
    db.add(entry)
    await db.flush()
    return entry
