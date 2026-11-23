import uuid
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict

from app.schemas.user import UserOut
from app.schemas.resource import ResourceOut


class TaskEvidenceCreate(BaseModel):
    file_path: str
    mime_type: str = "image/jpeg"
    note: Optional[str] = None


class TaskEvidenceOut(BaseModel):
    id: uuid.UUID
    task_id: uuid.UUID
    file_path: str
    mime_type: str
    note: Optional[str] = None
    uploaded_by: Optional[uuid.UUID] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TaskCreate(BaseModel):
    incident_id: uuid.UUID
    assigned_to: uuid.UUID
    title: str = Field(min_length=3, max_length=255)
    description: str = Field(min_length=5)
    priority: str = Field(default="medium")
    due_at: Optional[datetime] = None
    resource_id: Optional[uuid.UUID] = None
    allocated_quantity: Optional[float] = Field(default=None, ge=0)


class TaskRejectIn(BaseModel):
    reject_reason: str = Field(min_length=3)


class TaskProgressIn(BaseModel):
    status: str = Field(pattern="^(on_the_way|in_progress)$")
    progress_notes: Optional[str] = None


class TaskCompleteIn(BaseModel):
    completion_notes: Optional[str] = None


class TaskOut(BaseModel):
    id: uuid.UUID
    incident_id: uuid.UUID
    assigned_to: uuid.UUID
    assigned_by: Optional[uuid.UUID] = None
    resource_id: Optional[uuid.UUID] = None
    allocated_quantity: Optional[float] = None
    title: str
    description: str
    priority: str
    status: str
    due_at: Optional[datetime] = None
    reject_reason: Optional[str] = None
    progress_notes: Optional[str] = None
    completed_at: Optional[datetime] = None
    confirmed_by: Optional[uuid.UUID] = None
    confirmed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    # Nested info
    assignee: Optional[UserOut] = None
    assigner: Optional[UserOut] = None
    resource: Optional[ResourceOut] = None
    evidence: List[TaskEvidenceOut] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)
