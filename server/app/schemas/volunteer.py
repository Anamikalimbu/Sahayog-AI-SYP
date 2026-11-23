import uuid
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict

from app.schemas.user import UserOut


class VolunteerProfileBase(BaseModel):
    skills: List[str] = Field(default_factory=list)
    vehicle_type: Optional[str] = None
    latitude: float = 26.8378
    longitude: float = 87.1592
    is_available: bool = True
    capacity_notes: Optional[str] = None


class VolunteerProfileUpdate(BaseModel):
    skills: Optional[List[str]] = None
    vehicle_type: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    is_available: Optional[bool] = None
    capacity_notes: Optional[str] = None


class VolunteerOut(VolunteerProfileBase):
    id: uuid.UUID
    user_id: uuid.UUID
    user: UserOut
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
