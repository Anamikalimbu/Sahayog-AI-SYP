import uuid
from typing import Optional, List
from sqlalchemy import String, Text, Float, Boolean, ForeignKey, JSON, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import TimeStampedUUIDModel


class VolunteerProfile(TimeStampedUUIDModel):
    __tablename__ = "volunteers"

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True
    )
    skills: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    vehicle_type: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    latitude: Mapped[float] = mapped_column(Float, default=26.8378, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, default=87.1592, nullable=False)
    is_available: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False, index=True)
    capacity_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Relationships
    user: Mapped["User"] = relationship("User", backref="volunteer_profile")
