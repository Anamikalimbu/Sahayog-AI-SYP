import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, ForeignKey, String, JSON, func
from sqlalchemy.orm import relationship

from app.db.base import Base, GUID


class AuditLog(Base):
    """
    Append-only security and operational audit trail.
    Never update or delete audit log records.
    """
    __tablename__ = "audit_logs"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4, index=True)
    actor_id = Column(GUID(), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    action = Column(String(50), nullable=False, index=True)
    target_type = Column(String(50), nullable=False, index=True)
    target_id = Column(String(50), nullable=True, index=True)
    metadata_ = Column("metadata", JSON, default=dict, nullable=False)
    ip = Column(String(45), nullable=True)
    user_agent = Column(String(255), nullable=True)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        server_default=func.now(),
        nullable=False,
        index=True,
    )

    actor = relationship("User", back_populates="audit_logs", foreign_keys=[actor_id])
