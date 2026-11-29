import uuid
from typing import Optional, List
from sqlalchemy import String, Text, Integer, ForeignKey, JSON, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import TimeStampedUUIDModel


class AIFeedback(TimeStampedUUIDModel):
    __tablename__ = "ai_feedback"

    incident_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("incidents.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    coordinator_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )

    # Per-field verdicts: "correct", "wrong", or "corrected"
    crisis_type_verdict: Mapped[str] = mapped_column(String(20), default="correct", nullable=False)
    crisis_type_corrected: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)

    people_affected_verdict: Mapped[str] = mapped_column(String(20), default="correct", nullable=False)
    people_affected_corrected: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    needs_verdict: Mapped[str] = mapped_column(String(20), default="correct", nullable=False)
    needs_corrected: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)

    vulnerable_groups_verdict: Mapped[str] = mapped_column(String(20), default="correct", nullable=False)
    vulnerable_groups_corrected: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)

    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Relationships
    incident: Mapped["Incident"] = relationship("Incident")
    coordinator: Mapped[Optional["User"]] = relationship("User")
