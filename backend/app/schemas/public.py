from datetime import datetime
from typing import Any, Dict, List, Optional
from uuid import UUID
from pydantic import BaseModel, Field
from app.schemas.common import AppEmailStr


class PublicStats(BaseModel):
    active_incidents: int
    resolved_today: int
    resources_available: int
    updated_at: datetime
    demo_mode: bool = True


class IncidentGeometry(BaseModel):
    type: str = "Point"
    coordinates: List[float]  # [longitude, latitude]


class IncidentProperties(BaseModel):
    id: str
    crisis_type: str
    district: str
    severity_label: str
    created_at: datetime


class IncidentFeature(BaseModel):
    type: str = "Feature"
    geometry: IncidentGeometry
    properties: IncidentProperties


class PublicIncidentGeoJSON(BaseModel):
    type: str = "FeatureCollection"
    features: List[IncidentFeature]


class AlertRead(BaseModel):
    id: UUID
    level: str
    title: str
    body: str
    district: Optional[str] = None
    created_at: datetime
    expires_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class SafetyTipRead(BaseModel):
    id: UUID
    hazard: str
    text_en: str
    text_ne: str

    model_config = {"from_attributes": True}


class EmergencyContactRead(BaseModel):
    id: UUID
    name_en: str
    name_ne: str
    number: str
    priority: int = 0

    model_config = {"from_attributes": True}


class ContactMessageCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: AppEmailStr
    message: str = Field(..., min_length=10, max_length=2000)
    website_url: Optional[str] = Field(default="", description="Honeypot field; must remain empty")
