import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, ConfigDict


class ResourceBase(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    resource_type: str
    quantity: float = Field(ge=0)
    unit: str = "units"
    latitude: float = 26.8378
    longitude: float = 87.1592
    location_text: str
    contact_info: str
    availability: str = "available"
    low_stock_threshold: float = 10.0
    provider_org: str = "Koshi Provincial Crisis Pool"
    department_id: Optional[uuid.UUID] = None
    image_path: Optional[str] = None


class ResourceCreate(ResourceBase):
    pass


class ResourceUpdate(BaseModel):
    name: Optional[str] = None
    resource_type: Optional[str] = None
    quantity: Optional[float] = None
    unit: Optional[str] = None
    allocated_quantity: Optional[float] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    location_text: Optional[str] = None
    contact_info: Optional[str] = None
    availability: Optional[str] = None
    low_stock_threshold: Optional[float] = None
    provider_org: Optional[str] = None
    department_id: Optional[uuid.UUID] = None
    image_path: Optional[str] = None
    is_active: Optional[bool] = None


class ResourceOut(ResourceBase):
    id: uuid.UUID
    allocated_quantity: float
    available_quantity: float
    is_low_stock: bool
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ResourceAllocationIn(BaseModel):
    incident_id: uuid.UUID
    quantity: float = Field(gt=0, description="Quantity of units to allocate")
    notes: Optional[str] = None

