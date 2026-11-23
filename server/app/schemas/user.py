import uuid
import re
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict, field_validator

from app.models.user import RoleEnum, ApprovalStatusEnum

EMAIL_REGEX = re.compile(r"^[\w\.\+\-]+@[\w\.\-]+\.[a-zA-Z0-9\-]+$")


class UserBase(BaseModel):
    email: str = Field(min_length=5, max_length=255)
    full_name: str = Field(min_length=2, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=50)
    preferred_language: str = Field(default="en", max_length=10)

    @field_validator("email")
    @classmethod
    def validate_email_format(cls, v: str) -> str:
        v = v.strip().lower()
        if not EMAIL_REGEX.match(v):
            raise ValueError("Invalid email format")
        return v


class UserCreate(UserBase):
    password: str = Field(min_length=8, max_length=128)
    role: RoleEnum = RoleEnum.CITIZEN
    department_id: Optional[uuid.UUID] = None
    # Volunteer specific fields for signup
    skills: Optional[List[str]] = None
    vehicle_type: Optional[str] = None


class UserUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=255)
    phone: Optional[str] = None
    preferred_language: Optional[str] = None
    is_active: Optional[bool] = None
    role: Optional[RoleEnum] = None
    approval_status: Optional[ApprovalStatusEnum] = None
    department_id: Optional[uuid.UUID] = None


class UserPasswordChange(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8, max_length=128)


class UserOut(UserBase):
    id: uuid.UUID
    role: RoleEnum
    is_active: bool
    approval_status: ApprovalStatusEnum
    department_id: Optional[uuid.UUID] = None
    last_login_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
