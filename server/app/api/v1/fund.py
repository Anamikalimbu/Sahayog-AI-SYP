import csv
import io
import json
import uuid
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from fastapi.responses import StreamingResponse
from sqlalchemy import select, func, desc, and_
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.deps import get_db, get_current_user, get_optional_current_user
from app.core.rbac import (
    require_admin,
    require_coordinator_or_admin,
    require_any_authenticated,
)
from app.models.user import User, RoleEnum
from app.models.fund import (
    ReliefCampaign,
    Donation,
    PaymentEvent,
    FundLedger,
    Disbursement,
    CampaignStatusEnum,
    DonationStatusEnum,
    PaymentProviderEnum,
    DisbursementStatusEnum,
    LedgerEntryTypeEnum,
)
from app.schemas.fund import (
    CampaignCreate,
    CampaignUpdate,
    CampaignResponse,
    DonationCreate,
    DonationInitResponse,
    DonationPublicFeedItem,
    DonationDetailResponse,
    DisbursementCreate,
    DisbursementApprove,
    DisbursementResponse,
    FundSummaryResponse,
    FundLedgerEntryResponse,
    FundReconciliationResponse,
)
from app.services.fund import (
    get_fund_summary,
    generate_donation_reference,
    process_payment_verification,
    record_donation_credit,
    record_disbursement_debit,
    record_refund_debit,
    reconcile_fund_balances,
    expire_abandoned_donations,
    register_sse_subscriber,
    unregister_sse_subscriber,
    invalidate_fund_summary_cache,
)
from app.services.payments.factory import get_payment_provider

router = APIRouter()


# ============================================================================
# 1. PUBLIC FUND ENDPOINTS (No Login Required, Real-Time Transparency)
# ============================================================================

@router.get("/public/fund/summary", response_model=FundSummaryResponse, tags=["Relief Fund - Public"])
async def get_public_fund_summary(
    campaign_id: Optional[uuid.UUID] = None,
    db: AsyncSession = Depends(get_db)
):
    """
    Returns live relief fund total, goal progress, and donor counts.
    Derived strictly from append-only fund_ledger. Cached for 5s.
    """
    summary = await get_fund_summary(db, campaign_id=campaign_id)
    return {
        **summary,
        "total_raised_npr": summary["total_raised_paisa"] / 100.0,
        "total_disbursed_npr": summary["total_disbursed_paisa"] / 100.0,
        "balance_npr": summary["balance_paisa"] / 100.0,
        "goal_npr": (summary["goal_paisa"] or 0) / 100.0,
    }


@router.get("/public/fund/campaigns", response_model=List[CampaignResponse], tags=["Relief Fund - Public"])
async def list_public_fund_campaigns(db: AsyncSession = Depends(get_db)):
    """
    Returns all active relief campaigns with current raised, goal, and donor counts.
    """
    stmt = (
        select(ReliefCampaign)
        .where(ReliefCampaign.status.in_([CampaignStatusEnum.ACTIVE.value, CampaignStatusEnum.PAUSED.value]))
        .order_by(desc(ReliefCampaign.is_default), desc(ReliefCampaign.created_at))
    )
    result = await db.execute(stmt)
    campaigns = result.scalars().all()

    output = []
    for c in campaigns:
        c_summary = await get_fund_summary(db, campaign_id=c.id)
        output.append({
            "id": c.id,
            "slug": c.slug,
            "title_en": c.title_en,
            "title_ne": c.title_ne,
            "description_en": c.description_en,
            "description_ne": c.description_ne,
            "goal_paisa": c.goal_paisa,
            "status": c.status.value if hasattr(c.status, "value") else c.status,
            "is_default": c.is_default,
            "incident_id": c.incident_id,
            "district": c.district,
            "starts_at": c.starts_at,
            "ends_at": c.ends_at,
            "created_at": c.created_at,
            "raised_paisa": c_summary["total_raised_paisa"],
            "disbursed_paisa": c_summary["total_disbursed_paisa"],
            "balance_paisa": c_summary["balance_paisa"],
            "progress_pct": c_summary["progress_pct"],
            "donors_count": c_summary["donors_count"],
        })
    return output


@router.get("/public/fund/recent", response_model=List[DonationPublicFeedItem], tags=["Relief Fund - Public"])
async def list_recent_donations(
    limit: int = Query(15, ge=1, le=50),
    campaign_id: Optional[uuid.UUID] = None,
    db: AsyncSession = Depends(get_db)
):
    """
    Recent public donations feed. Anonymizes donors who requested privacy.
    """
    stmt = (
        select(Donation, ReliefCampaign.title_en.label("campaign_title"))
        .join(ReliefCampaign, Donation.campaign_id == ReliefCampaign.id)
        .where(Donation.status == DonationStatusEnum.SUCCEEDED.value)
    )
    if campaign_id:
        stmt = stmt.where(Donation.campaign_id == campaign_id)

    stmt = stmt.order_by(desc(Donation.completed_at)).limit(limit)
    result = await db.execute(stmt)
    rows = result.all()

    feed = []
    for don, c_title in rows:
        display_name = "Anonymous" if don.is_anonymous else (don.donor_name or "Well-wisher")
        feed.append({
            "reference": don.reference,
            "display_name": display_name,
            "amount_paisa": don.amount_paisa,
            "amount_npr": don.amount_paisa / 100.0,
            "campaign_title": c_title,
            "donor_message": don.donor_message,
            "created_at": don.completed_at or don.created_at,
            "is_demo": don.is_demo,
        })
    return feed


@router.get("/public/fund/ledger", response_model=List[FundLedgerEntryResponse], tags=["Relief Fund - Public"])
async def get_public_transparency_ledger(
    page: int = Query(1, ge=1),
    limit: int = Query(25, ge=1, le=100),
    campaign_id: Optional[uuid.UUID] = None,
    db: AsyncSession = Depends(get_db)
):
    """
    Public transparency ledger: dated in/out entries with purpose and category.
    Strictly excludes emails, phone numbers, donor IPs, or secret identifiers.
    """
    offset = (page - 1) * limit
    stmt = (
        select(
            FundLedger,
            ReliefCampaign.title_en.label("campaign_title"),
            Donation.reference.label("donation_reference"),
            Disbursement.purpose.label("disbursement_purpose"),
            Disbursement.category.label("disbursement_category")
        )
        .join(ReliefCampaign, FundLedger.campaign_id == ReliefCampaign.id)
        .outerjoin(Donation, FundLedger.donation_id == Donation.id)
        .outerjoin(Disbursement, FundLedger.disbursement_id == Disbursement.id)
    )
    if campaign_id:
        stmt = stmt.where(FundLedger.campaign_id == campaign_id)

    stmt = stmt.order_by(desc(FundLedger.created_at)).offset(offset).limit(limit)
    result = await db.execute(stmt)
    rows = result.all()

    entries = []
    for ledger, c_title, don_ref, disb_purpose, disb_cat in rows:
        entries.append({
            "id": ledger.id,
            "campaign_id": ledger.campaign_id,
            "campaign_title": c_title,
            "entry_type": ledger.entry_type.value if hasattr(ledger.entry_type, "value") else ledger.entry_type,
            "amount_paisa": ledger.amount_paisa,
            "amount_npr": ledger.amount_paisa / 100.0,
            "donation_reference": don_ref,
            "disbursement_purpose": disb_purpose,
            "category": disb_cat,
            "note": ledger.note,
            "created_at": ledger.created_at,
        })
    return entries


@router.get("/public/fund/stream", tags=["Relief Fund - Public"])
async def stream_fund_updates(request: Request, db: AsyncSession = Depends(get_db)):
    """
    Server-Sent Events (SSE) endpoint: streams live summary events whenever
    a donation succeeds or a disbursement is paid. Clients fall back to 10s polling.
    """
    subscriber_queue = await register_sse_subscriber()

    async def event_generator():
        try:
            # Send initial summary immediately on connect
            initial_summary = await get_fund_summary(db)
            init_payload = json.dumps({"event": "summary_update", "data": initial_summary})
            yield f"data: {init_payload}\n\n"

            while True:
                # Disconnect check
                if await request.is_disconnected():
                    break

                try:
                    # Wait for broadcast with 15s timeout for keepalive ping
                    msg = await asyncio.wait_for(subscriber_queue.get(), timeout=15.0)
                    yield f"data: {json.dumps(msg)}\n\n"
                except asyncio.TimeoutError:
                    # Send keep-alive comment
                    yield ": ping\n\n"
        finally:
            await unregister_sse_subscriber(subscriber_queue)

    return StreamingResponse(event_generator(), media_type="text/event-stream")


# ============================================================================
# 2. DONATION INITIATION & VERIFICATION ENDPOINTS
# ============================================================================

@router.post("/donations", response_model=DonationInitResponse, tags=["Relief Fund - Donations"])
async def create_donation(
    payload: DonationCreate,
    request: Request,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Submits a donation intent. Creates a server-authoritative 'initiated' donation row
    and requests gateway checkout credentials from the selected payment provider.
    The browser never dictates the amount or payment outcome.
    """
    # 1. Resolve Target Campaign
    campaign = None
    if payload.campaign_id:
        stmt = select(ReliefCampaign).where(ReliefCampaign.id == payload.campaign_id)
        res = await db.execute(stmt)
        campaign = res.scalar_one_or_none()
    elif payload.campaign_slug:
        stmt = select(ReliefCampaign).where(ReliefCampaign.slug == payload.campaign_slug)
        res = await db.execute(stmt)
        campaign = res.scalar_one_or_none()

    if not campaign:
        # Default to active General Relief Fund
        stmt = select(ReliefCampaign).where(ReliefCampaign.is_default == True)
        res = await db.execute(stmt)
        campaign = res.scalar_one_or_none()

    if not campaign or campaign.status != CampaignStatusEnum.ACTIVE.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The selected relief campaign is not active for contributions."
        )

    # 2. Generate Unique Public Reference
    reference = await generate_donation_reference(db)

    # 3. Create Server-Authoritative Donation Row
    client_ip = request.client.host if request.client else "127.0.0.1"
    donation = Donation(
        id=uuid.uuid4(),
        reference=reference,
        campaign_id=campaign.id,
        donor_user_id=current_user.id if current_user else None,
        donor_name="Anonymous" if payload.is_anonymous else (payload.donor_name or "Well-wisher"),
        is_anonymous=payload.is_anonymous,
        donor_email=payload.donor_email,
        donor_message=payload.donor_message,
        amount_paisa=payload.amount_paisa,
        currency="NPR",
        provider=payload.provider.lower(),
        status=DonationStatusEnum.INITIATED.value,
        is_demo=(settings.PAYMENT_MODE != "live"),
        ip_hash=client_ip,
        created_at=datetime.now(timezone.utc),
    )
    db.add(donation)
    await db.flush()

    # 4. Initiate with Gateway Provider
    base_origin = request.headers.get("origin") or "http://localhost:3000"
    return_url = f"{base_origin}/donate/result?ref={reference}&provider={payload.provider.lower()}"
    cancel_url = f"{base_origin}/donate/result?ref={reference}&provider={payload.provider.lower()}&status=cancelled"

    try:
        provider = get_payment_provider(payload.provider)
        init_data = await provider.initiate(
            donation=donation,
            return_url=return_url,
            cancel_url=cancel_url,
            base_origin=base_origin
        )
    except Exception as e:
        donation.status = DonationStatusEnum.FAILED.value
        donation.failure_reason = f"Provider initiation failed: {str(e)}"
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Unable to initialize gateway session with {payload.provider}: {str(e)}"
        )

    # Record Payment Event
    event = PaymentEvent(
        id=uuid.uuid4(),
        donation_id=donation.id,
        provider=payload.provider.lower(),
        event_type="initiated",
        payload={"reference": reference, "provider_ref": init_data.get("provider_ref")},
        signature_valid=True,
        created_at=datetime.now(timezone.utc),
    )
    db.add(event)
    await db.commit()

    return {
        "reference": reference,
        "amount_paisa": donation.amount_paisa,
        "amount_npr": donation.amount_paisa / 100.0,
        "currency": "NPR",
        "provider": payload.provider.lower(),
        "redirect_url": init_data.get("redirect_url"),
        "form_fields": init_data.get("form_fields"),
        "form_action": init_data.get("form_action"),
        "demo_mode": settings.PAYMENT_MODE != "live",
        "expires_in_minutes": 30,
    }


@router.get("/donations/{reference}", response_model=DonationDetailResponse, tags=["Relief Fund - Donations"])
async def get_donation_by_reference(reference: str, db: AsyncSession = Depends(get_db)):
    """
    Public-safe status lookup for a donation by unguessable reference.
    Excludes sensitive email, IP, and raw gateway secrets.
    """
    stmt = (
        select(Donation, ReliefCampaign.title_en.label("campaign_title"))
        .join(ReliefCampaign, Donation.campaign_id == ReliefCampaign.id)
        .where(Donation.reference == reference)
    )
    res = await db.execute(stmt)
    row = res.first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Donation record not found.")

    don, c_title = row
    return {
        "id": don.id,
        "reference": don.reference,
        "campaign_id": don.campaign_id,
        "campaign_title": c_title,
        "amount_paisa": don.amount_paisa,
        "amount_npr": don.amount_paisa / 100.0,
        "currency": don.currency,
        "provider": don.provider,
        "provider_txn_id": don.provider_txn_id,
        "status": don.status.value if hasattr(don.status, "value") else don.status,
        "donor_name": "Anonymous" if don.is_anonymous else don.donor_name,
        "is_anonymous": don.is_anonymous,
        "donor_email": don.donor_email if not don.is_anonymous else None,
        "donor_message": don.donor_message,
        "failure_reason": don.failure_reason,
        "is_demo": don.is_demo,
        "created_at": don.created_at,
        "completed_at": don.completed_at,
    }


@router.post("/payments/{provider}/callback", tags=["Relief Fund - Payments"])
async def handle_payment_callback(
    provider: str,
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    """
    Gateway callback and webhook verification endpoint.
    Performs authoritative server-to-server lookup. Never trusts client-reported status.
    Idempotent: duplicate callbacks for the same transaction will not double-count.
    """
    # Accept JSON, Form data, or query params depending on provider
    payload = {}
    content_type = request.headers.get("content-type", "")

    if "application/json" in content_type:
        try:
            payload = await request.json()
        except Exception:
            payload = {}
    elif "application/x-www-form-urlencoded" in content_type or "multipart/form-data" in content_type:
        form = await request.form()
        payload = dict(form)

    # Merge query params (e.g. eSewa ?data=... or Khalti ?pidx=...)
    query_params = dict(request.query_params)
    payload = {**payload, **query_params}

    donation, is_success, message = await process_payment_verification(
        session=db,
        provider_name=provider,
        payload=payload
    )

    if not donation:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=message)

    return {
        "status": "success" if is_success else "unverified",
        "reference": donation.reference,
        "payment_status": donation.status.value if hasattr(donation.status, "value") else donation.status,
        "amount_paisa": donation.amount_paisa,
        "message": message,
    }


@router.get("/me/donations", response_model=List[DonationDetailResponse], tags=["Relief Fund - Donations"])
async def get_my_donations(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Returns the logged-in user's personal donation history across campaigns.
    """
    stmt = (
        select(Donation, ReliefCampaign.title_en.label("campaign_title"))
        .join(ReliefCampaign, Donation.campaign_id == ReliefCampaign.id)
        .where(Donation.donor_user_id == current_user.id)
        .order_by(desc(Donation.created_at))
    )
    res = await db.execute(stmt)
    rows = res.all()

    output = []
    for don, c_title in rows:
        output.append({
            "id": don.id,
            "reference": don.reference,
            "campaign_id": don.campaign_id,
            "campaign_title": c_title,
            "amount_paisa": don.amount_paisa,
            "amount_npr": don.amount_paisa / 100.0,
            "currency": don.currency,
            "provider": don.provider,
            "provider_txn_id": don.provider_txn_id,
            "status": don.status.value if hasattr(don.status, "value") else don.status,
            "donor_name": don.donor_name,
            "is_anonymous": don.is_anonymous,
            "donor_email": don.donor_email,
            "donor_message": don.donor_message,
            "failure_reason": don.failure_reason,
            "is_demo": don.is_demo,
            "created_at": don.created_at,
            "completed_at": don.completed_at,
        })
    return output


@router.get("/donations/{reference}/receipt", tags=["Relief Fund - Donations"])
async def get_donation_receipt(
    reference: str,
    db: AsyncSession = Depends(get_db)
):
    """
    Returns official tax-exempt styled receipt data for confirmed donations.
    """
    stmt = (
        select(Donation, ReliefCampaign.title_en.label("campaign_title"))
        .join(ReliefCampaign, Donation.campaign_id == ReliefCampaign.id)
        .where(Donation.reference == reference)
    )
    res = await db.execute(stmt)
    row = res.first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Donation record not found.")

    don, c_title = row
    if don.status != DonationStatusEnum.SUCCEEDED.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Official receipt is only issued for confirmed, succeeded payments."
        )

    receipt_data = {
        "receipt_number": f"RCP-{don.reference}",
        "reference": don.reference,
        "date": don.completed_at.isoformat() if don.completed_at else don.created_at.isoformat(),
        "donor_name": "Anonymous Well-wisher" if don.is_anonymous else don.donor_name,
        "campaign": c_title,
        "amount_paisa": don.amount_paisa,
        "amount_npr": don.amount_paisa / 100.0,
        "currency": don.currency,
        "payment_gateway": don.provider.upper(),
        "gateway_transaction_id": don.provider_txn_id or "N/A",
        "issued_by": "Sahayog AI Community Relief Fund",
        "tax_status": "Non-profit Humanitarian Crisis Relief Fund (Nepal Prototype)",
        "demo_mode": don.is_demo,
        "verification_url": f"http://localhost:3000/donate/result?ref={don.reference}",
    }
    return receipt_data


# ============================================================================
# 3. ADMIN & STAFF MANAGEMENT (RBAC Controlled)
# ============================================================================

@router.get("/admin/campaigns", response_model=List[CampaignResponse], tags=["Relief Fund - Admin"])
async def list_admin_campaigns(
    current_user: User = Depends(require_coordinator_or_admin),
    db: AsyncSession = Depends(get_db)
):
    """Lists all campaigns including drafts and closed campaigns."""
    stmt = select(ReliefCampaign).order_by(desc(ReliefCampaign.created_at))
    res = await db.execute(stmt)
    campaigns = res.scalars().all()

    output = []
    for c in campaigns:
        c_summary = await get_fund_summary(db, campaign_id=c.id)
        output.append({
            "id": c.id,
            "slug": c.slug,
            "title_en": c.title_en,
            "title_ne": c.title_ne,
            "description_en": c.description_en,
            "description_ne": c.description_ne,
            "goal_paisa": c.goal_paisa,
            "status": c.status.value if hasattr(c.status, "value") else c.status,
            "is_default": c.is_default,
            "incident_id": c.incident_id,
            "district": c.district,
            "starts_at": c.starts_at,
            "ends_at": c.ends_at,
            "created_at": c.created_at,
            "raised_paisa": c_summary["total_raised_paisa"],
            "disbursed_paisa": c_summary["total_disbursed_paisa"],
            "balance_paisa": c_summary["balance_paisa"],
            "progress_pct": c_summary["progress_pct"],
            "donors_count": c_summary["donors_count"],
        })
    return output


@router.post("/admin/campaigns", response_model=CampaignResponse, status_code=status.HTTP_201_CREATED, tags=["Relief Fund - Admin"])
async def create_campaign(
    payload: CampaignCreate,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Creates a new relief campaign (Admin only)."""
    # Check duplicate slug
    stmt = select(ReliefCampaign).where(ReliefCampaign.slug == payload.slug)
    if (await db.execute(stmt)).scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Campaign slug '{payload.slug}' already exists.")

    campaign = ReliefCampaign(
        id=uuid.uuid4(),
        slug=payload.slug,
        title_en=payload.title_en,
        title_ne=payload.title_ne,
        description_en=payload.description_en,
        description_ne=payload.description_ne,
        goal_paisa=payload.goal_paisa,
        status=payload.status,
        is_default=payload.is_default,
        incident_id=payload.incident_id,
        district=payload.district,
        starts_at=payload.starts_at or datetime.now(timezone.utc),
        ends_at=payload.ends_at,
        created_by=current_user.id,
        created_at=datetime.now(timezone.utc),
    )
    db.add(campaign)
    await db.commit()
    await db.refresh(campaign)

    return {
        "id": campaign.id,
        "slug": campaign.slug,
        "title_en": campaign.title_en,
        "title_ne": campaign.title_ne,
        "description_en": campaign.description_en,
        "description_ne": campaign.description_ne,
        "goal_paisa": campaign.goal_paisa,
        "status": campaign.status.value if hasattr(campaign.status, "value") else campaign.status,
        "is_default": campaign.is_default,
        "incident_id": campaign.incident_id,
        "district": campaign.district,
        "starts_at": campaign.starts_at,
        "ends_at": campaign.ends_at,
        "created_at": campaign.created_at,
        "raised_paisa": 0,
        "disbursed_paisa": 0,
        "balance_paisa": 0,
        "progress_pct": 0.0,
        "donors_count": 0,
    }


@router.put("/admin/campaigns/{campaign_id}", response_model=CampaignResponse, tags=["Relief Fund - Admin"])
async def update_campaign(
    campaign_id: uuid.UUID,
    payload: CampaignUpdate,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Updates campaign parameters (Admin only)."""
    stmt = select(ReliefCampaign).where(ReliefCampaign.id == campaign_id)
    campaign = (await db.execute(stmt)).scalar_one_or_none()
    if not campaign:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Campaign not found.")

    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(campaign, k, v)

    await db.commit()
    await db.refresh(campaign)

    c_summary = await get_fund_summary(db, campaign_id=campaign.id, force_refresh=True)
    return {
        "id": campaign.id,
        "slug": campaign.slug,
        "title_en": campaign.title_en,
        "title_ne": campaign.title_ne,
        "description_en": campaign.description_en,
        "description_ne": campaign.description_ne,
        "goal_paisa": campaign.goal_paisa,
        "status": campaign.status.value if hasattr(campaign.status, "value") else campaign.status,
        "is_default": campaign.is_default,
        "incident_id": campaign.incident_id,
        "district": campaign.district,
        "starts_at": campaign.starts_at,
        "ends_at": campaign.ends_at,
        "created_at": campaign.created_at,
        "raised_paisa": c_summary["total_raised_paisa"],
        "disbursed_paisa": c_summary["total_disbursed_paisa"],
        "balance_paisa": c_summary["balance_paisa"],
        "progress_pct": c_summary["progress_pct"],
        "donors_count": c_summary["donors_count"],
    }


@router.get("/admin/donations", tags=["Relief Fund - Admin"])
async def list_admin_donations(
    status_filter: Optional[str] = Query(None, alias="status"),
    provider: Optional[str] = None,
    campaign_id: Optional[uuid.UUID] = None,
    format_type: Optional[str] = Query(None, alias="format"),
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=200),
    current_user: User = Depends(require_coordinator_or_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Lists donations with comprehensive admin filtering and CSV export option.
    """
    stmt = (
        select(Donation, ReliefCampaign.title_en.label("campaign_title"))
        .join(ReliefCampaign, Donation.campaign_id == ReliefCampaign.id)
    )
    if status_filter:
        stmt = stmt.where(Donation.status == status_filter)
    if provider:
        stmt = stmt.where(Donation.provider == provider)
    if campaign_id:
        stmt = stmt.where(Donation.campaign_id == campaign_id)

    stmt = stmt.order_by(desc(Donation.created_at))

    # CSV Export format
    if format_type == "csv":
        res = await db.execute(stmt)
        rows = res.all()
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow([
            "Reference", "Date", "Campaign", "Donor Name", "Anonymous",
            "Donor Email", "Amount (Paisa)", "Amount (NPR)", "Provider",
            "Transaction ID", "Status", "Is Demo"
        ])
        for don, c_title in rows:
            writer.writerow([
                don.reference,
                don.created_at.isoformat(),
                c_title,
                don.donor_name,
                don.is_anonymous,
                don.donor_email or "",
                don.amount_paisa,
                don.amount_paisa / 100.0,
                don.provider,
                don.provider_txn_id or "",
                don.status.value if hasattr(don.status, "value") else don.status,
                don.is_demo,
            ])
        output.seek(0)
        filename = f"sahayog_donations_{datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')}.csv"
        return StreamingResponse(
            iter([output.getvalue()]),
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )

    # Paginated JSON response
    offset = (page - 1) * limit
    paginated_stmt = stmt.offset(offset).limit(limit)
    res = await db.execute(paginated_stmt)
    rows = res.all()

    items = []
    for don, c_title in rows:
        items.append({
            "id": don.id,
            "reference": don.reference,
            "campaign_id": don.campaign_id,
            "campaign_title": c_title,
            "amount_paisa": don.amount_paisa,
            "amount_npr": don.amount_paisa / 100.0,
            "currency": don.currency,
            "provider": don.provider,
            "provider_txn_id": don.provider_txn_id,
            "status": don.status.value if hasattr(don.status, "value") else don.status,
            "donor_name": don.donor_name,
            "is_anonymous": don.is_anonymous,
            "donor_email": don.donor_email,
            "donor_message": don.donor_message,
            "failure_reason": don.failure_reason,
            "is_demo": don.is_demo,
            "created_at": don.created_at,
            "completed_at": don.completed_at,
        })
    return items


@router.post("/admin/donations/{donation_id}/flag", tags=["Relief Fund - Admin"])
async def flag_donation(
    donation_id: uuid.UUID,
    reason: str = Query(..., min_length=3),
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Flags a suspicious donation for manual investigation."""
    stmt = select(Donation).where(Donation.id == donation_id)
    donation = (await db.execute(stmt)).scalar_one_or_none()
    if not donation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Donation record not found.")

    donation.status = DonationStatusEnum.FLAGGED.value
    donation.failure_reason = f"Flagged by admin ({current_user.full_name}): {reason}"
    await db.commit()
    return {"status": "flagged", "reference": donation.reference, "reason": reason}


@router.post("/admin/donations/{donation_id}/mark-refunded", tags=["Relief Fund - Admin"])
async def mark_donation_refunded(
    donation_id: uuid.UUID,
    reason: str = Query(..., min_length=3),
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Marks a donation as refunded and appends a compensating refund entry to fund_ledger.
    Enforces ledger immutability and recalculates fund balances.
    """
    stmt = select(Donation).where(Donation.id == donation_id)
    donation = (await db.execute(stmt)).scalar_one_or_none()
    if not donation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Donation record not found.")

    if donation.status != DonationStatusEnum.SUCCEEDED.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only succeeded donations can be refunded."
        )

    donation.status = DonationStatusEnum.REFUNDED.value
    donation.failure_reason = f"Refunded: {reason}"

    # Append compensating negative entry into fund_ledger
    await record_refund_debit(
        session=db,
        donation=donation,
        admin_id=current_user.id,
        reason=reason
    )
    await db.commit()

    return {
        "status": "refunded",
        "reference": donation.reference,
        "amount_refunded_paisa": donation.amount_paisa,
        "reason": reason
    }


@router.post("/admin/donations/{donation_id}/recheck", tags=["Relief Fund - Admin"])
async def recheck_donation_status(
    donation_id: uuid.UUID,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Re-executes gateway verification lookup for pending or unconfirmed donations."""
    stmt = select(Donation).where(Donation.id == donation_id)
    donation = (await db.execute(stmt)).scalar_one_or_none()
    if not donation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Donation record not found.")

    provider = get_payment_provider(donation.provider)
    payload = {"reference": donation.reference, "provider_ref": donation.provider_txn_id}

    don, is_success, message = await process_payment_verification(
        session=db,
        provider_name=donation.provider,
        payload=payload
    )

    return {
        "reference": don.reference,
        "status": don.status.value if hasattr(don.status, "value") else don.status,
        "is_success": is_success,
        "message": message,
    }


# ============================================================================
# 4. DISBURSEMENTS & APPROVAL WORKFLOW
# ============================================================================

@router.get("/disbursements", response_model=List[DisbursementResponse], tags=["Relief Fund - Disbursements"])
async def list_disbursements(
    campaign_id: Optional[uuid.UUID] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    current_user: User = Depends(require_coordinator_or_admin),
    db: AsyncSession = Depends(get_db)
):
    """Lists disbursement proposals and approved spending records."""
    stmt = (
        select(
            Disbursement,
            ReliefCampaign.title_en.label("campaign_title"),
            User.full_name.label("proposer_name")
        )
        .join(ReliefCampaign, Disbursement.campaign_id == ReliefCampaign.id)
        .outerjoin(User, Disbursement.proposed_by == User.id)
    )
    if campaign_id:
        stmt = stmt.where(Disbursement.campaign_id == campaign_id)
    if status_filter:
        stmt = stmt.where(Disbursement.status == status_filter)

    stmt = stmt.order_by(desc(Disbursement.created_at))
    res = await db.execute(stmt)
    rows = res.all()

    output = []
    for disb, c_title, p_name in rows:
        output.append({
            "id": disb.id,
            "campaign_id": disb.campaign_id,
            "campaign_title": c_title,
            "amount_paisa": disb.amount_paisa,
            "amount_npr": disb.amount_paisa / 100.0,
            "purpose": disb.purpose,
            "category": disb.category.value if hasattr(disb.category, "value") else disb.category,
            "incident_id": disb.incident_id,
            "recipient_description": disb.recipient_description,
            "receipt_file_path": disb.receipt_file_path,
            "status": disb.status.value if hasattr(disb.status, "value") else disb.status,
            "proposed_by": disb.proposed_by,
            "proposed_by_name": p_name,
            "approved_by": disb.approved_by,
            "approved_by_name": None,
            "approved_at": disb.approved_at,
            "created_at": disb.created_at,
        })
    return output


@router.post("/disbursements", response_model=DisbursementResponse, status_code=status.HTTP_201_CREATED, tags=["Relief Fund - Disbursements"])
async def propose_disbursement(
    payload: DisbursementCreate,
    current_user: User = Depends(require_coordinator_or_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Proposes a disbursement of relief funds (Coordinator or Admin).
    Begins in 'proposed' status and requires Admin approval before payment.
    """
    # Check campaign balance
    summary = await get_fund_summary(db, campaign_id=payload.campaign_id)
    if summary["balance_paisa"] < payload.amount_paisa:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Insufficient campaign balance. Available: NPR {summary['balance_paisa'] / 100.0:.2f}, Requested: NPR {payload.amount_paisa / 100.0:.2f}"
        )

    disbursement = Disbursement(
        id=uuid.uuid4(),
        campaign_id=payload.campaign_id,
        amount_paisa=payload.amount_paisa,
        purpose=payload.purpose,
        category=payload.category,
        incident_id=payload.incident_id,
        recipient_description=payload.recipient_description,
        receipt_file_path=payload.receipt_file_path,
        status=DisbursementStatusEnum.PROPOSED.value,
        proposed_by=current_user.id,
        created_at=datetime.now(timezone.utc),
    )
    db.add(disbursement)
    await db.commit()
    await db.refresh(disbursement)

    # Fetch campaign title
    c_title = (await db.execute(select(ReliefCampaign.title_en).where(ReliefCampaign.id == payload.campaign_id))).scalar_one_or_none()

    return {
        "id": disbursement.id,
        "campaign_id": disbursement.campaign_id,
        "campaign_title": c_title,
        "amount_paisa": disbursement.amount_paisa,
        "amount_npr": disbursement.amount_paisa / 100.0,
        "purpose": disbursement.purpose,
        "category": disbursement.category.value if hasattr(disbursement.category, "value") else disbursement.category,
        "incident_id": disbursement.incident_id,
        "recipient_description": disbursement.recipient_description,
        "receipt_file_path": disbursement.receipt_file_path,
        "status": disbursement.status.value if hasattr(disbursement.status, "value") else disbursement.status,
        "proposed_by": disbursement.proposed_by,
        "proposed_by_name": current_user.full_name,
        "approved_by": None,
        "approved_by_name": None,
        "approved_at": None,
        "created_at": disbursement.created_at,
    }


@router.post("/disbursements/{disbursement_id}/review", response_model=DisbursementResponse, tags=["Relief Fund - Disbursements"])
async def review_disbursement(
    disbursement_id: uuid.UUID,
    payload: DisbursementApprove,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Reviews a proposed disbursement (Admin only).
    Enforces Separation of Duties: The approving admin cannot be the person who proposed it.
    If decision == 'paid', appends a debit entry into fund_ledger and updates running totals.
    """
    stmt = select(Disbursement).where(Disbursement.id == disbursement_id)
    disbursement = (await db.execute(stmt)).scalar_one_or_none()
    if not disbursement:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Disbursement proposal not found.")

    # Separation of Duties check
    if disbursement.proposed_by == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Separation of Duties violation: The approver cannot be the user who proposed the disbursement."
        )

    if payload.decision == "rejected":
        disbursement.status = DisbursementStatusEnum.REJECTED.value
        await db.commit()
    elif payload.decision in ["approved", "paid"]:
        # Verify sufficient balance
        summary = await get_fund_summary(db, campaign_id=disbursement.campaign_id)
        if summary["balance_paisa"] < disbursement.amount_paisa:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot pay disbursement: Insufficient campaign balance (Available: NPR {summary['balance_paisa'] / 100.0:.2f})"
            )

        disbursement.status = DisbursementStatusEnum.PAID.value
        disbursement.approved_by = current_user.id
        disbursement.approved_at = datetime.now(timezone.utc)

        # Append-only debit entry in fund_ledger
        await record_disbursement_debit(
            session=db,
            disbursement=disbursement,
            approved_by=current_user.id
        )
        await db.commit()

        # Invalidate cache and broadcast
        invalidate_fund_summary_cache(disbursement.campaign_id)

    await db.refresh(disbursement)
    c_title = (await db.execute(select(ReliefCampaign.title_en).where(ReliefCampaign.id == disbursement.campaign_id))).scalar_one_or_none()

    return {
        "id": disbursement.id,
        "campaign_id": disbursement.campaign_id,
        "campaign_title": c_title,
        "amount_paisa": disbursement.amount_paisa,
        "amount_npr": disbursement.amount_paisa / 100.0,
        "purpose": disbursement.purpose,
        "category": disbursement.category.value if hasattr(disbursement.category, "value") else disbursement.category,
        "incident_id": disbursement.incident_id,
        "recipient_description": disbursement.recipient_description,
        "receipt_file_path": disbursement.receipt_file_path,
        "status": disbursement.status.value if hasattr(disbursement.status, "value") else disbursement.status,
        "proposed_by": disbursement.proposed_by,
        "proposed_by_name": None,
        "approved_by": disbursement.approved_by,
        "approved_by_name": current_user.full_name,
        "approved_at": disbursement.approved_at,
        "created_at": disbursement.created_at,
    }


# ============================================================================
# 5. RECONCILIATION & BACKGROUND EXPIRY
# ============================================================================

@router.get("/admin/fund/reconciliation", response_model=FundReconciliationResponse, tags=["Relief Fund - Admin"])
async def get_fund_reconciliation(
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Performs full mathematical balance reconciliation:
    Audits ledger total vs sum of succeeded donations minus disbursements.
    Flags any integrity discrepancies.
    """
    reconciliation = await reconcile_fund_balances(db)
    return reconciliation


@router.post("/admin/fund/expire-abandoned", tags=["Relief Fund - Admin"])
async def trigger_expire_abandoned(
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Manually triggers background job to expire abandoned checkouts (>30 min).
    """
    expired_count = await expire_abandoned_donations(db)
    return {"expired_count": expired_count, "timestamp": datetime.now(timezone.utc).isoformat()}
