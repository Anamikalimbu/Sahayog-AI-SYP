import uuid
from datetime import datetime
from typing import Optional
from sqlalchemy import String, Text, Integer, DateTime, Boolean, Uuid, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import TimeStampedUUIDModel


class Alert(TimeStampedUUIDModel):
    __tablename__ = "alerts"

    level: Mapped[str] = mapped_column(String(20), default="info", nullable=False, index=True)  # info, warning, critical
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    title_ne: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    body_ne: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    district: Mapped[Optional[str]] = mapped_column(String(100), nullable=True, index=True)
    expires_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="published", server_default="published", nullable=False, index=True)  # draft | published | rejected
    source: Mapped[str] = mapped_column(String(20), default="manual", server_default="manual", nullable=False, index=True)  # manual | mock | bipad | dhm
    external_id: Mapped[Optional[str]] = mapped_column(String(128), nullable=True, unique=True, index=True)
    raw_data: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    reviewed_by: Mapped[Optional[uuid.UUID]] = mapped_column(Uuid, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    reviewed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    reject_reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)


class SafetyTip(TimeStampedUUIDModel):
    __tablename__ = "safety_tips"

    hazard: Mapped[str] = mapped_column(String(50), nullable=False, index=True)  # flood, landslide, earthquake, fire
    text_en: Mapped[str] = mapped_column(Text, nullable=False)
    text_ne: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[Optional[str]] = mapped_column(String(50), nullable=True, default="general")
    order_num: Mapped[int] = mapped_column(Integer, default=0, nullable=False)


class EmergencyContact(TimeStampedUUIDModel):
    __tablename__ = "emergency_contacts"

    name_en: Mapped[str] = mapped_column(String(100), nullable=False)
    name_ne: Mapped[str] = mapped_column(String(100), nullable=False)
    number: Mapped[str] = mapped_column(String(50), nullable=False)
    description_en: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    description_ne: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    is_toll_free: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    order_num: Mapped[int] = mapped_column(Integer, default=0, nullable=False)


class ContactMessage(TimeStampedUUIDModel):
    __tablename__ = "contact_messages"

    name: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    ip_hash: Mapped[Optional[str]] = mapped_column(String(64), nullable=True, index=True)
    status: Mapped[str] = mapped_column(String(20), default="unread", nullable=False, index=True)
