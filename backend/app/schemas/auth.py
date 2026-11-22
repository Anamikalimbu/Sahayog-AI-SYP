from datetime import datetime
from typing import List, Optional
from uuid import UUID
from pydantic import BaseModel, Field

from app.core.permissions import Role, ApprovalStatus
from app.schemas.common import AppEmailStr


class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=100)
    email: AppEmailStr
    password: str = Field(..., min_length=10)
    confirm_password: str = Field(..., min_length=10)
    role: str = Field(..., pattern="^(citizen|volunteer)$")
    phone: Optional[str] = None
    # Volunteer specific optional fields
    skills: Optional[List[str]] = Field(default_factory=list)
    vehicle_type: Optional[str] = None
    is_available: Optional[bool] = True


class LoginRequest(BaseModel):
    email: AppEmailStr
    password: str
    remember: bool = False


class AuthMeResponse(BaseModel):
    id: UUID
    full_name: str
    email: AppEmailStr
    role: Role
    permissions: List[str]
    approval_status: ApprovalStatus
    preferred_language: str
    is_active: bool
    phone: Optional[str] = None
    department_id: Optional[UUID] = None

    model_config = {"from_attributes": True}


class ForgotPasswordRequest(BaseModel):
    email: AppEmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(..., min_length=10)
    confirm_password: str = Field(..., min_length=10)


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=10)
    confirm_password: str = Field(..., min_length=10)


class AcceptInviteRequest(BaseModel):
    token: str
    password: str = Field(..., min_length=10)
    confirm_password: str = Field(..., min_length=10)
    full_name: Optional[str] = Field(None, min_length=2, max_length=100)


class VerifyEmailRequest(BaseModel):
    token: str


class SessionRead(BaseModel):
    id: UUID
    family_id: UUID
    user_agent: Optional[str] = None
    ip: Optional[str] = None
    remember: bool
    created_at: datetime
    last_used_at: Optional[datetime] = None
    is_current: bool = False

    model_config = {"from_attributes": True}
