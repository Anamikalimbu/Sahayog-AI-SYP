from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from app.db.base import Base, UUIDPrimaryKeyMixin, TimestampMixin, GUID


class Incident(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """
    Minimal incident model for public map and statistics.
    Later phases will attach multi-modal reports, AI extractions, and tasks.
    """
    __tablename__ = "incidents"

    crisis_type = Column(String(50), nullable=False, index=True)  # flood, landslide, earthquake, fire, etc.
    status = Column(String(30), default="reported", nullable=False, index=True)  # reported, verified, in_progress, resolved, closed
    verification_state = Column(String(30), default="unverified", nullable=False, index=True)  # unverified, verified, rejected
    severity_label = Column(String(20), default="medium", nullable=False, index=True)  # low, medium, high, critical
    district = Column(String(100), nullable=False, index=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    reporter_id = Column(GUID(), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    resolved_at = Column(DateTime(timezone=True), nullable=True)

    reporter = relationship("User", foreign_keys=[reporter_id])


class Resource(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """
    Minimal resource model for public availability counters.
    """
    __tablename__ = "resources"

    resource_type = Column(String(100), nullable=False, index=True)
    quantity = Column(Integer, default=1, nullable=False)
    availability = Column(String(30), default="available", nullable=False, index=True)  # available, allocated, in_use
    is_active = Column(Boolean, default=True, nullable=False)


class Alert(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """
    Public emergency and disaster warning alerts.
    """
    __tablename__ = "alerts"

    level = Column(String(20), default="info", nullable=False, index=True)  # info, warning, critical
    title = Column(String(255), nullable=False)
    body = Column(Text, nullable=False)
    district = Column(String(100), nullable=True, index=True)
    is_active = Column(Boolean, default=True, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=True)


class SafetyTip(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """
    Public disaster safety checklists with bilingual text (English & Nepali).
    """
    __tablename__ = "safety_tips"

    hazard = Column(String(50), nullable=False, index=True)  # flood, landslide, earthquake, general
    text_en = Column(Text, nullable=False)
    text_ne = Column(Text, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)


class EmergencyContact(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """
    Verified emergency numbers (Police 100, Fire 101, Ambulance 102, etc.).
    """
    __tablename__ = "emergency_contacts"

    name_en = Column(String(100), nullable=False)
    name_ne = Column(String(100), nullable=False)
    number = Column(String(20), nullable=False)
    priority = Column(Integer, default=0, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)


class ContactMessage(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """
    Landing page contact submissions with rate-limiting and anti-spam protection.
    """
    __tablename__ = "contact_messages"

    name = Column(String(100), nullable=False)
    email = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    ip_hash = Column(String(64), nullable=False, index=True)
    status = Column(String(20), default="unread", nullable=False, index=True)  # unread, read, archived
