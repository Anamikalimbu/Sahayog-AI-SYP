from datetime import datetime
from typing import List, Optional
from uuid import UUID
from pydantic import BaseModel, Field

from app.core.permissions import ApprovalStatus
from app.schemas.common import AppEmailStr


class VolunteerProfileRead(BaseModel):
    id: Optional[UUID] = None
    user_id: Optional[UUID] = None
    skills: List[str] = Field(default_factory=list)
    vehicle_type: Optional[str] = None
    is_available: bool = True
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class VolunteerDetailRead(BaseModel):
    id: UUID
    user_id: UUID
    full_name: str
    email: AppEmailStr
    phone: Optional[str] = None
    approval_status: ApprovalStatus
    skills: List[str] = Field(default_factory=list)
    vehicle_type: Optional[str] = None
    is_available: bool = True
    created_at: datetime

    model_config = {"from_attributes": True}


class VolunteerUpdateOwn(BaseModel):
    skills: Optional[List[str]] = None
    vehicle_type: Optional[str] = None
    is_available: Optional[bool] = None


class VolunteerApprovalAction(BaseModel):
    reason: Optional[str] = None
