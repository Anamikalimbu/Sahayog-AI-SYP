import enum
import uuid
from typing import Optional
from sqlalchemy import String, Text, Float, Boolean, ForeignKey, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import TimeStampedUUIDModel


class ResourceTypeEnum(str, enum.Enum):
    FOOD = "food"
    WATER = "water"
    MEDICINE = "medicine"
    SHELTER = "shelter"
    VEHICLE = "vehicle"
    EQUIPMENT = "equipment"
    PERSONNEL = "personnel"


class ResourceAvailabilityEnum(str, enum.Enum):
    AVAILABLE = "available"
    LIMITED = "limited"
    UNAVAILABLE = "unavailable"


class Resource(TimeStampedUUIDModel):
    __tablename__ = "resources"

    name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    resource_type: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    quantity: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    unit: Mapped[str] = mapped_column(String(50), default="units", nullable=False)
    allocated_quantity: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    latitude: Mapped[float] = mapped_column(Float, default=26.8378, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, default=87.1592, nullable=False)
    location_text: Mapped[str] = mapped_column(Text, nullable=False)
    contact_info: Mapped[str] = mapped_column(Text, nullable=False)
    availability: Mapped[str] = mapped_column(String(50), default="available", nullable=False, index=True)
    low_stock_threshold: Mapped[float] = mapped_column(Float, default=10.0, nullable=False)
    provider_org: Mapped[str] = mapped_column(String(200), default="Koshi Provincial Crisis Pool", nullable=False)
    department_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid,
        ForeignKey("departments.id", ondelete="SET NULL"),
        nullable=True
    )
    image_path: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False, index=True)

    # Relationships
    department: Mapped[Optional["Department"]] = relationship("Department")

    @property
    def available_quantity(self) -> float:
        return max(0.0, self.quantity - self.allocated_quantity)

    @property
    def is_low_stock(self) -> bool:
        return self.available_quantity <= self.low_stock_threshold


class ResourceType(TimeStampedUUIDModel):
    __tablename__ = "resource_types"

    name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False, index=True)
