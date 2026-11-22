from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Enum as SQLEnum,
    ForeignKey,
    Integer,
    String,
    JSON,
)
from sqlalchemy.orm import relationship

from app.db.base import Base, UUIDPrimaryKeyMixin, TimestampMixin, GUID
from app.core.permissions import Role, ApprovalStatus


class User(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "users"

    full_name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(
        SQLEnum(Role, native_enum=False, length=20),
        default=Role.CITIZEN,
        nullable=False,
        index=True,
    )
    phone = Column(String(20), nullable=True)
    preferred_language = Column(String(5), default="en", nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    approval_status = Column(
        SQLEnum(ApprovalStatus, native_enum=False, length=20),
        default=ApprovalStatus.NOT_REQUIRED,
        nullable=False,
        index=True,
    )
    email_verified_at = Column(DateTime(timezone=True), nullable=True)
    failed_login_count = Column(Integer, default=0, nullable=False)
    locked_until = Column(DateTime(timezone=True), nullable=True)
    token_version = Column(Integer, default=1, nullable=False)
    last_login_at = Column(DateTime(timezone=True), nullable=True)
    password_changed_at = Column(DateTime(timezone=True), nullable=True)
    department_id = Column(GUID(), ForeignKey("departments.id"), nullable=True)

    department = relationship("Department", back_populates="users")
    volunteer_profile = relationship("VolunteerProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    refresh_tokens = relationship("RefreshToken", back_populates="user", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="actor", foreign_keys="AuditLog.actor_id")


class VolunteerProfile(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "volunteer_profiles"

    user_id = Column(GUID(), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    skills = Column(JSON, default=list, nullable=False)
    vehicle_type = Column(String(50), nullable=True)
    is_available = Column(Boolean, default=True, nullable=False)

    user = relationship("User", back_populates="volunteer_profile")
