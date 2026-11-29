import uuid
from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, ConfigDict


class IncidentMediaOut(BaseModel):
    id: uuid.UUID
    file_path: str
    mime_type: str
    kind: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class IncidentCreate(BaseModel):
    description: str = Field(min_length=5, description="Crisis report description")
    title: Optional[str] = None
    crisis_type: Optional[str] = "other"
    people_affected: Optional[int] = Field(default=None, ge=0)
    immediate_needs: List[str] = Field(default_factory=list)
    vulnerable_groups: List[str] = Field(default_factory=list)
    latitude: Optional[float] = 26.8378
    longitude: Optional[float] = 87.1592
    location_text: str = Field(default="Sunsari, Koshi Province, Nepal")
    district: str = Field(default="Sunsari")
    contact_phone: Optional[str] = None
    client_uuid: Optional[str] = None
    is_draft: bool = False
    media_urls: List[str] = Field(default_factory=list)


class IncidentUpdate(BaseModel):
    title: Optional[str] = None
    crisis_type: Optional[str] = None
    people_affected: Optional[int] = None
    immediate_needs: Optional[List[str]] = None
    vulnerable_groups: Optional[List[str]] = None
    location_text: Optional[str] = None
    district: Optional[str] = None
    coordinator_notes: Optional[str] = None
    status: Optional[str] = None
    verification_state: Optional[str] = None


class IncidentOut(BaseModel):
    id: uuid.UUID
    public_id: str
    reporter_id: Optional[uuid.UUID] = None
    source: str
    raw_text: str
    original_language: str
    normalized_text: Optional[str] = None
    title: str
    crisis_type: str
    people_affected: Optional[int] = None
    immediate_needs: List[str]
    vulnerable_groups: List[str]
    latitude: float
    longitude: float
    location_text: str
    district: str
    contact_phone: Optional[str] = None
    status: str
    verification_state: str
    priority_score: float
    priority_label: str
    priority_factors: Optional[Dict[str, Any]] = None
    ai_confidence: float
    ai_extraction: Optional[Dict[str, Any]] = None
    ai_status: str
    duplicate_of_id: Optional[uuid.UUID] = None
    coordinator_notes: Optional[str] = None
    is_draft: bool
    client_uuid: Optional[str] = None
    media: List[IncidentMediaOut] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class IncidentMapItem(BaseModel):
    id: uuid.UUID
    public_id: str
    title: str
    crisis_type: str
    latitude: float
    longitude: float
    priority_score: float
    priority_label: str
    status: str
    verification_state: str

    model_config = ConfigDict(from_attributes=True)


class DuplicateCandidateSummary(BaseModel):
    id: str
    public_id: str
    title: str
    crisis_type: str
    district: str
    priority_score: float
    status: str


class DuplicateMergePreview(BaseModel):
    combined_immediate_needs: List[str]
    combined_vulnerable_groups: List[str]
    suggested_people_affected: int


class DuplicateCandidateOut(BaseModel):
    primary_incident: DuplicateCandidateSummary
    duplicate_incident: DuplicateCandidateSummary
    distance_meters: float
    text_similarity_percent: float
    match_score: float
    merge_preview: DuplicateMergePreview


class TimelineEventOut(BaseModel):
    id: str
    event_type: str
    label: str
    timestamp: datetime
    actor_role: Optional[str] = None
    details: Optional[Dict[str, Any]] = None

    model_config = ConfigDict(from_attributes=True)

