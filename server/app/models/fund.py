import enum
import uuid
from datetime import datetime, timezone
from typing import Optional, Dict, Any
from sqlalchemy import (
    String,
    Text,
    BigInteger,
    Boolean,
    ForeignKey,
    JSON,
    CheckConstraint,
    Index,
    UniqueConstraint,
    DateTime,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import TimeStampedUUIDModel, Base


class CampaignStatusEnum(str, enum.Enum):
    DRAFT = "draft"
    ACTIVE = "active"
    PAUSED = "paused"
    CLOSED = "closed"


class DonationStatusEnum(str, enum.Enum):
    INITIATED = "initiated"
    PENDING = "pending"
    SUCCEEDED = "succeeded"
    FAILED = "failed"
    EXPIRED = "expired"
    FLAGGED = "flagged"
    REFUNDED = "refunded"


class PaymentProviderEnum(str, enum.Enum):
    MOCK = "mock"
    ESEWA = "esewa"
    KHALTI = "khalti"


class LedgerEntryTypeEnum(str, enum.Enum):
    DONATION = "donation"
    REFUND = "refund"
    DISBURSEMENT = "disbursement"
    ADJUSTMENT = "adjustment"


class DisbursementCategoryEnum(str, enum.Enum):
    FOOD = "food"
    WATER = "water"
    MEDICINE = "medicine"
    SHELTER = "shelter"
    TRANSPORT = "transport"
    EQUIPMENT = "equipment"
    OTHER = "other"


class DisbursementStatusEnum(str, enum.Enum):
    PROPOSED = "proposed"
    APPROVED = "approved"
    REJECTED = "rejected"
    PAID = "paid"


class ReliefCampaign(TimeStampedUUIDModel):
    """Relief campaign (General Relief Fund or crisis/incident linked)."""
    __tablename__ = "relief_campaigns"

    slug: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    title_en: Mapped[str] = mapped_column(String(255), nullable=False)
    title_ne: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    description_en: Mapped[str] = mapped_column(Text, nullable=False)
    description_ne: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    goal_paisa: Mapped[Optional[int]] = mapped_column(BigInteger, nullable=True)
    status: Mapped[str] = mapped_column(
        String(20),
        default=CampaignStatusEnum.ACTIVE.value,
        index=True,
        nullable=False,
    )
    is_default: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    incident_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid, ForeignKey("incidents.id", ondelete="SET NULL"), nullable=True, index=True
    )
    district: Mapped[Optional[str]] = mapped_column(String(100), nullable=True, index=True)
    starts_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    ends_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_by: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    # Relationships
    donations = relationship("Donation", back_populates="campaign", cascade="all, delete-orphan")
    ledger_entries = relationship("FundLedger", back_populates="campaign")
    disbursements = relationship("Disbursement", back_populates="campaign")


class Donation(TimeStampedUUIDModel):
    """Individual donation record with integer paisa amount and gateway reference."""
    __tablename__ = "donations"
    __table_args__ = (
        CheckConstraint("amount_paisa > 0", name="chk_donation_amount_positive"),
        Index("ix_donations_status_created_at", "status", "created_at"),
        UniqueConstraint("provider", "provider_txn_id", name="uq_donations_provider_txn_id"),
    )

    reference: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    campaign_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("relief_campaigns.id", ondelete="RESTRICT"), index=True, nullable=False
    )
    donor_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="SET NULL"), index=True, nullable=True
    )
    donor_name: Mapped[str] = mapped_column(String(150), default="Anonymous Donor", nullable=False)
    is_anonymous: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    donor_email: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    donor_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    amount_paisa: Mapped[int] = mapped_column(BigInteger, nullable=False)
    currency: Mapped[str] = mapped_column(String(10), default="NPR", nullable=False)
    provider: Mapped[str] = mapped_column(
        String(50), default=PaymentProviderEnum.MOCK.value, nullable=False
    )
    provider_txn_id: Mapped[Optional[str]] = mapped_column(String(150), nullable=True, index=True)
    status: Mapped[str] = mapped_column(
        String(30), default=DonationStatusEnum.INITIATED.value, index=True, nullable=False
    )
    failure_reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    ip_hash: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=True, index=True, nullable=False)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Relationships
    campaign = relationship("ReliefCampaign", back_populates="donations")
    donor_user = relationship("User", foreign_keys=[donor_user_id])
    payment_events = relationship("PaymentEvent", back_populates="donation", cascade="all, delete-orphan")
    ledger_entries = relationship("FundLedger", back_populates="donation")


class PaymentEvent(Base):
    """Audit log of raw gateway payloads received for a donation."""
    __tablename__ = "payment_events"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4, index=True)
    donation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("donations.id", ondelete="CASCADE"), index=True, nullable=False
    )
    provider: Mapped[str] = mapped_column(String(50), nullable=False)
    event_type: Mapped[str] = mapped_column(String(100), nullable=False)
    payload: Mapped[Dict[str, Any]] = mapped_column(JSON, nullable=False)
    signature_valid: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )

    donation = relationship("Donation", back_populates="payment_events")


class FundLedger(Base):
    """
    Append-only immutable fund ledger.
    Single source of truth for all balances.
    UPDATE and DELETE are forbidden via database trigger.
    """
    __tablename__ = "fund_ledger"
    __table_args__ = (
        Index("ix_fund_ledger_campaign_created", "campaign_id", "created_at"),
        Index("ix_fund_ledger_entry_type_created", "entry_type", "created_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4, index=True)
    campaign_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("relief_campaigns.id", ondelete="RESTRICT"), index=True, nullable=False
    )
    entry_type: Mapped[str] = mapped_column(String(30), nullable=False)  # donation|refund|disbursement|adjustment
    amount_paisa: Mapped[int] = mapped_column(BigInteger, nullable=False)  # positive in, negative out
    donation_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid, ForeignKey("donations.id", ondelete="SET NULL"), nullable=True, index=True
    )
    disbursement_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid, ForeignKey("disbursements.id", ondelete="SET NULL"), nullable=True, index=True
    )
    note: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_by: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )

    campaign = relationship("ReliefCampaign", back_populates="ledger_entries")
    donation = relationship("Donation", back_populates="ledger_entries")
    disbursement = relationship("Disbursement", back_populates="ledger_entries")


class Disbursement(TimeStampedUUIDModel):
    """Disbursement of funds proposed by coordinator and approved by admin."""
    __tablename__ = "disbursements"
    __table_args__ = (
        CheckConstraint("amount_paisa > 0", name="chk_disbursement_amount_positive"),
        Index("ix_disbursements_status_created_at", "status", "created_at"),
    )

    campaign_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("relief_campaigns.id", ondelete="RESTRICT"), index=True, nullable=False
    )
    amount_paisa: Mapped[int] = mapped_column(BigInteger, nullable=False)
    purpose: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(
        String(50), default=DisbursementCategoryEnum.OTHER.value, nullable=False
    )
    incident_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid, ForeignKey("incidents.id", ondelete="SET NULL"), nullable=True, index=True
    )
    resource_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid, ForeignKey("resources.id", ondelete="SET NULL"), nullable=True, index=True
    )
    task_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid, ForeignKey("tasks.id", ondelete="SET NULL"), nullable=True, index=True
    )
    recipient_description: Mapped[str] = mapped_column(Text, nullable=False)
    receipt_file_path: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    status: Mapped[str] = mapped_column(
        String(30), default=DisbursementStatusEnum.PROPOSED.value, index=True, nullable=False
    )
    proposed_by: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    approved_by: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="RESTRICT"), nullable=True
    )
    approved_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    campaign = relationship("ReliefCampaign", back_populates="disbursements")
    proposer = relationship("User", foreign_keys=[proposed_by])
    approver = relationship("User", foreign_keys=[approved_by])
    ledger_entries = relationship("FundLedger", back_populates="disbursement")
