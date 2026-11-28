import uuid
from typing import Optional, Any
from sqlalchemy import Float, Integer, Boolean, Uuid, ForeignKey, select
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.base import TimeStampedUUIDModel
from app.core.config import settings as app_settings


class SystemSetting(TimeStampedUUIDModel):
    __tablename__ = "system_settings"

    ai_confidence_threshold: Mapped[float] = mapped_column(Float, default=0.70, nullable=False)
    duplicate_radius_meters: Mapped[float] = mapped_column(Float, default=1000.0, nullable=False)
    duplicate_window_hours: Mapped[int] = mapped_column(Integer, default=24, nullable=False)
    auto_approve_volunteers: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    rate_limit_max_per_min: Mapped[int] = mapped_column(Integer, default=60, nullable=False)
    audit_log_retention_days: Mapped[int] = mapped_column(Integer, default=365, nullable=False)
    demo_mode: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    updated_by: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )


async def get_or_create_system_settings(db: AsyncSession) -> SystemSetting:
    """Fetch current system settings singleton row or create default if not yet present."""
    stmt = select(SystemSetting).limit(1)
    res = await db.execute(stmt)
    current = res.scalar_one_or_none()
    if not current:
        current = SystemSetting(
            ai_confidence_threshold=app_settings.AI_CONFIDENCE_THRESHOLD or 0.70,
            duplicate_radius_meters=1000.0,
            duplicate_window_hours=24,
            auto_approve_volunteers=False,
            rate_limit_max_per_min=60,
            audit_log_retention_days=365,
            demo_mode=True,
        )
        db.add(current)
        await db.commit()
        await db.refresh(current)
    return current


async def get_system_setting(db: AsyncSession, key: str, default: Any = None) -> Any:
    """Safely get a specific setting attribute with fallback to provided default."""
    try:
        current = await get_or_create_system_settings(db)
        return getattr(current, key, default)
    except Exception:
        return default
