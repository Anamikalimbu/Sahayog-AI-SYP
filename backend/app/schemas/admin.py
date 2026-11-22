from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, Field


class AdminStats(BaseModel):
    total_users: int
    active_users: int
    total_volunteers: int
    active_volunteers: int
    pending_volunteers: int
    total_incidents: int
    active_incidents: int
    total_resources: int
    audit_events_count: int


class DepartmentRead(BaseModel):
    id: UUID
    name: str
    code: str
    description: Optional[str] = None
    user_count: int = 0
    created_at: datetime

    model_config = {"from_attributes": True}


class DepartmentCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    code: str = Field(..., min_length=2, max_length=20)
    description: Optional[str] = None
