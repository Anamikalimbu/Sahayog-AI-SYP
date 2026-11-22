from datetime import datetime
from typing import List, Optional
from uuid import UUID
from pydantic import BaseModel, Field

from app.core.permissions import Role, ApprovalStatus
from app.schemas.common import AppEmailStr


class VolunteerProfileRead(BaseModel):
    skills: List[str] = Field(default_factory=list)
    vehicle_type: Optional[str] = None
    is_available: bool = True

    model_config = {"from_attributes": True}


class UserRead(BaseModel):
    id: UUID
    full_name: str
    email: AppEmailStr
    role: Role
    phone: Optional[str] = None
    preferred_language: str = "en"
    is_active: bool
    approval_status: ApprovalStatus
    email_verified_at: Optional[datetime] = None
    last_login_at: Optional[datetime] = None
    locked_until: Optional[datetime] = None
    department_id: Optional[UUID] = None
    volunteer_profile: Optional[VolunteerProfileRead] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class UserCreateInvite(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=100)
    email: AppEmailStr
    role: Role
    phone: Optional[str] = None
    department_id: Optional[UUID] = None


class UserUpdateRole(BaseModel):
    role: Role


class ProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=100)
    phone: Optional[str] = None
    preferred_language: Optional[str] = Field(None, pattern="^(en|ne)$")
    skills: Optional[List[str]] = None
    vehicle_type: Optional[str] = None
    is_available: Optional[bool] = None


class VolunteerApprovalRequest(BaseModel):
    reason: Optional[str] = None
