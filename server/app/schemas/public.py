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
    created_at: datetime
    expires_at: Optional[datetime] = None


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
