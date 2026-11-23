import uuid
from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, EmailStr, field_validator


# --- Campaign Schemas ---

class CampaignBase(BaseModel):
    title_en: str = Field(..., min_length=3, max_length=255)
    title_ne: Optional[str] = Field(None, max_length=255)
    description_en: Optional[str] = None
    description_ne: Optional[str] = None
    goal_paisa: Optional[int] = Field(None, ge=1000)
    status: str = Field("active", pattern="^(draft|active|paused|closed)$")
    district: Optional[str] = None
    starts_at: Optional[datetime] = None
    ends_at: Optional[datetime] = None


class CampaignCreate(CampaignBase):
    slug: str = Field(..., min_length=3, max_length=100, pattern="^[a-z0-9-]+$")
    is_default: bool = False
    incident_id: Optional[uuid.UUID] = None


class CampaignUpdate(BaseModel):
    title_en: Optional[str] = None
    title_ne: Optional[str] = None
    description_en: Optional[str] = None
    description_ne: Optional[str] = None
    goal_paisa: Optional[int] = None
    status: Optional[str] = Field(None, pattern="^(draft|active|paused|closed)$")
    district: Optional[str] = None
    is_default: Optional[bool] = None
    ends_at: Optional[datetime] = None


class CampaignResponse(CampaignBase):
    id: uuid.UUID
    slug: str
    is_default: bool
    incident_id: Optional[uuid.UUID] = None
    created_at: datetime
    # Aggregates
    raised_paisa: int = 0
    disbursed_paisa: int = 0
    balance_paisa: int = 0
    progress_pct: float = 0.0
    donors_count: int = 0

    class Config:
        from_attributes = True


# --- Donation Schemas ---

class DonationCreate(BaseModel):
    campaign_id: Optional[uuid.UUID] = None
    campaign_slug: Optional[str] = None
    amount_paisa: int = Field(..., ge=1000, le=50000000)  # Min NPR 10 (1000 paisa), Max NPR 500,000 (50,000,000 paisa)
    provider: str = Field("mock", pattern="^(mock|esewa|khalti)$")
    donor_name: Optional[str] = Field(None, max_length=150)
    is_anonymous: bool = False
    donor_email: Optional[str] = Field(None, max_length=255)
    donor_message: Optional[str] = Field(None, max_length=500)

    @field_validator("donor_name", mode="after")
    @classmethod
    def clean_donor_name(cls, v, info):
        if info.data.get("is_anonymous"):
            return "Anonymous"
        return v or "Well-wisher"


class DonationInitResponse(BaseModel):
    reference: str
    amount_paisa: int
    amount_npr: float
    currency: str = "NPR"
    provider: str
    redirect_url: Optional[str] = None
    form_fields: Optional[Dict[str, Any]] = None
    form_action: Optional[str] = None
    demo_mode: bool = True
    expires_in_minutes: int = 30


class DonationPublicFeedItem(BaseModel):
    reference: str
    display_name: str
    amount_paisa: int
    amount_npr: float
    campaign_title: str
    donor_message: Optional[str] = None
    created_at: datetime
    is_demo: bool = False


class DonationDetailResponse(BaseModel):
    id: uuid.UUID
    reference: str
    campaign_id: uuid.UUID
    campaign_title: Optional[str] = None
    amount_paisa: int
    amount_npr: float
    currency: str
    provider: str
    provider_txn_id: Optional[str] = None
    status: str
    donor_name: str
    is_anonymous: bool
    donor_email: Optional[str] = None
    donor_message: Optional[str] = None
    failure_reason: Optional[str] = None
    is_demo: bool
    created_at: datetime
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# --- Disbursement Schemas ---

class DisbursementCreate(BaseModel):
    campaign_id: uuid.UUID
    amount_paisa: int = Field(..., ge=100)
    purpose: str = Field(..., min_length=5, max_length=500)
    category: str = Field(..., pattern="^(food|water|medicine|shelter|transport|equipment|other)$")
    incident_id: Optional[uuid.UUID] = None
    recipient_description: str = Field(..., min_length=3, max_length=255)
    receipt_file_path: Optional[str] = None


class DisbursementApprove(BaseModel):
    decision: str = Field(..., pattern="^(approved|rejected|paid)$")
    note: Optional[str] = None


class DisbursementResponse(BaseModel):
    id: uuid.UUID
    campaign_id: uuid.UUID
    campaign_title: Optional[str] = None
    amount_paisa: int
    amount_npr: float
    purpose: str
    category: str
    incident_id: Optional[uuid.UUID] = None
    recipient_description: str
    receipt_file_path: Optional[str] = None
    status: str
    proposed_by: Optional[uuid.UUID] = None
    proposed_by_name: Optional[str] = None
    approved_by: Optional[uuid.UUID] = None
    approved_by_name: Optional[str] = None
    approved_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


# --- Fund Summary & Ledger Schemas ---

class FundSummaryResponse(BaseModel):
    total_raised_paisa: int
    total_disbursed_paisa: int
    balance_paisa: int
    goal_paisa: int
    progress_pct: float
    donors_count: int
    total_raised_npr: float
    total_disbursed_npr: float
    balance_npr: float
    goal_npr: float
    last_donation_at: Optional[str] = None
    updated_at: str
    demo_mode: bool


class FundLedgerEntryResponse(BaseModel):
    id: uuid.UUID
    campaign_id: uuid.UUID
    campaign_title: Optional[str] = None
    entry_type: str  # donation, disbursement, refund, adjustment
    amount_paisa: int
    amount_npr: float
    donation_reference: Optional[str] = None
    disbursement_purpose: Optional[str] = None
    category: Optional[str] = None
    note: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class FundReconciliationResponse(BaseModel):
    ledger_balance_paisa: int
    ledger_raised_paisa: int
    ledger_disbursed_paisa: int
    donations_succeeded_sum_paisa: int
    disbursements_paid_sum_paisa: int
    calculated_balance_paisa: int
    difference_paisa: int
    is_balanced: bool
    status: str
    inspected_at: str
