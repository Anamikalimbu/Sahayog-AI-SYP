import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, ConfigDict, field_validator


class SystemSettingsIn(BaseModel):
    ai_confidence_threshold: float = Field(default=0.70, ge=0.0, le=100.0)
    duplicate_radius_meters: float = Field(default=1000.0, ge=50.0, le=10000.0)
    duplicate_window_hours: int = Field(default=24, ge=1, le=168)
    auto_approve_volunteers: bool = False
    rate_limit_max_per_min: int = Field(default=60, ge=5, le=10000)
    audit_log_retention_days: int = Field(default=365, ge=7, le=3650)
    demo_mode: bool = True

    @field_validator("ai_confidence_threshold", mode="before")
    @classmethod
    def normalize_confidence(cls, v):
        try:
            val = float(v)
            if val > 1.0:
                val = val / 100.0
            return max(0.0, min(1.0, val))
        except (ValueError, TypeError):
            return 0.70


class SystemSettingsOut(BaseModel):
    id: uuid.UUID
    ai_confidence_threshold: float
    duplicate_radius_meters: float
    duplicate_window_hours: int
    auto_approve_volunteers: bool
    rate_limit_max_per_min: int
    audit_log_retention_days: int
    demo_mode: bool
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ResourceTypeCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    description: Optional[str] = None


class ResourceTypeUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    description: Optional[str] = None
    is_active: Optional[bool] = None


class ResourceTypeOut(BaseModel):
    id: uuid.UUID
    name: str
    description: Optional[str] = None
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
