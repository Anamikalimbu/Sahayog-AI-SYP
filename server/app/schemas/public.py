import uuid
from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, EmailStr, Field


class PublicStatsResponse(BaseModel):
    active_incidents: int
    resolved_today: int
    resources_available: int
    updated_at: datetime
    demo_mode: bool = True


class PublicMapFeatureProperties(BaseModel):
    id: str
    crisis_type: str
    district: str
    severity_label: str
    created_at: datetime


class PublicMapGeometry(BaseModel):
    type: str = "Point"
    coordinates: List[float]  # [longitude, latitude]


class PublicMapFeature(BaseModel):
    type: str = "Feature"
    geometry: PublicMapGeometry
    properties: PublicMapFeatureProperties


class PublicMapCollection(BaseModel):
    type: str = "FeatureCollection"
    features: List[PublicMapFeature]


class PublicAlertItem(BaseModel):
    id: uuid.UUID
    level: str
    title: str
    title_ne: Optional[str] = None
    body: str
    body_ne: Optional[str] = None
    district: Optional[str] = None
    source: str = "manual"
    reviewed_by: Optional[uuid.UUID] = None
    reviewed_at: Optional[datetime] = None
    created_at: datetime
    expires_at: Optional[datetime] = None


class AdminAlertOut(BaseModel):
    id: uuid.UUID
    level: str
    title: str
    title_ne: Optional[str] = None
    body: str
    body_ne: Optional[str] = None
    district: Optional[str] = None
    status: str
    source: str
    external_id: Optional[str] = None
    raw_data: Optional[str] = None
    reviewed_by: Optional[uuid.UUID] = None
    reviewed_at: Optional[datetime] = None
    reject_reason: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class AdminAlertApproveIn(BaseModel):
    title: Optional[str] = Field(None, min_length=3, max_length=255)
    title_ne: Optional[str] = Field(None, max_length=255)
    body: Optional[str] = Field(None, min_length=5, max_length=5000)
    body_ne: Optional[str] = Field(None, max_length=5000)
    level: Optional[str] = Field(None, pattern="^(info|warning|critical)$")
    district: Optional[str] = Field(None, max_length=100)


class AdminAlertRejectIn(BaseModel):
    reason: str = Field(..., min_length=3, max_length=1000)


class AlertIngestSummaryOut(BaseModel):
    fetched: int
    created: int
    skipped: int
    created_count: int
    skipped_duplicates: int
    below_threshold: int
    errors: List[str] = []
    created_ids: List[uuid.UUID] = []


class PublicSafetyTipItem(BaseModel):
    id: uuid.UUID
    hazard: str
    text_en: str
    text_ne: str
    category: Optional[str] = "general"
    order_num: int = 0


class PublicEmergencyContactItem(BaseModel):
    id: uuid.UUID
    name_en: str
    name_ne: str
    number: str
    description_en: Optional[str] = None
    description_ne: Optional[str] = None
    is_toll_free: bool = True
    order_num: int = 0


class ContactMessageCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    message: str = Field(..., min_length=5, max_length=3000)
    honeypot: Optional[str] = Field(None, max_length=50)  # spam trap: must be empty


class ContactMessageResponse(BaseModel):
    success: bool = True
    message: str
