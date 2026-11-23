import enum
import uuid
from typing import Optional, List, Dict, Any
from sqlalchemy import String, Text, Integer, Float, Boolean, ForeignKey, JSON, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import TimeStampedUUIDModel


class CrisisTypeEnum(str, enum.Enum):
    FLOOD = "flood"
    LANDSLIDE = "landslide"
    EARTHQUAKE = "earthquake"
    FIRE = "fire"
    MEDICAL = "medical"
    OTHER = "other"


class IncidentStatusEnum(str, enum.Enum):
    REPORTED = "reported"
    VERIFIED = "verified"
    ASSIGNED = "assigned"
    IN_PROGRESS = "in_progress"
    RESOLVED = "resolved"
    REJECTED = "rejected"
    CLOSED = "closed"


class VerificationStateEnum(str, enum.Enum):
    UNVERIFIED = "unverified"
    NEEDS_REVIEW = "needs_review"
    VERIFIED = "verified"
    REJECTED = "rejected"


class PriorityLabelEnum(str, enum.Enum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class AIStatusEnum(str, enum.Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    DONE = "done"
    FAILED = "failed"
    SKIPPED = "skipped"


class Incident(TimeStampedUUIDModel):
    __tablename__ = "incidents"

    public_id: Mapped[str] = mapped_column(String(20), unique=True, nullable=False, index=True)
    reporter_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )
    source: Mapped[str] = mapped_column(String(20), default="web", nullable=False)
    raw_text: Mapped[str] = mapped_column(Text, nullable=False)
    original_language: Mapped[str] = mapped_column(String(10), default="ne", nullable=False)
    normalized_text: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    crisis_type: Mapped[str] = mapped_column(String(50), default="other", nullable=False, index=True)
    people_affected: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    immediate_needs: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    vulnerable_groups: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    location_text: Mapped[str] = mapped_column(Text, nullable=False)
    district: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    contact_phone: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    status: Mapped[str] = mapped_column(String(50), default="reported", nullable=False, index=True)
    verification_state: Mapped[str] = mapped_column(String(50), default="unverified", nullable=False, index=True)
    priority_score: Mapped[float] = mapped_column(Float, default=50.0, nullable=False, index=True)
    priority_label: Mapped[str] = mapped_column(String(20), default="medium", nullable=False, index=True)
    priority_factors: Mapped[Optional[Dict[str, Any]]] = mapped_column(JSON, nullable=True)
    ai_confidence: Mapped[float] = mapped_column(Float, default=0.8, nullable=False)
    ai_extraction: Mapped[Optional[Dict[str, Any]]] = mapped_column(JSON, nullable=True)
    ai_status: Mapped[str] = mapped_column(String(20), default="pending", nullable=False, index=True)
    duplicate_of_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid,
        ForeignKey("incidents.id", ondelete="SET NULL"),
        nullable=True
    )
    coordinator_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_draft: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    client_uuid: Mapped[Optional[str]] = mapped_column(String(64), unique=True, nullable=True, index=True)

    # Relationships
    reporter: Mapped[Optional["User"]] = relationship("User", foreign_keys=[reporter_id])
    media: Mapped[List["IncidentMedia"]] = relationship("IncidentMedia", back_populates="incident", cascade="all, delete-orphan")


class IncidentMedia(TimeStampedUUIDModel):
    __tablename__ = "incident_media"

    incident_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("incidents.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    file_path: Mapped[str] = mapped_column(String(500), nullable=False)
    mime_type: Mapped[str] = mapped_column(String(100), nullable=False)
    kind: Mapped[str] = mapped_column(String(20), default="image", nullable=False)
    uploaded_by: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    incident: Mapped["Incident"] = relationship("Incident", back_populates="media")
