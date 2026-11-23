import asyncio
import secrets
import time
import uuid
from datetime import datetime, timezone, timedelta
from typing import Optional, Dict, Any, List, Set, Tuple
from sqlalchemy import select, func, text, update
from sqlalchemy.ext.asyncio import AsyncSession, AsyncConnection

from app.core.config import settings
from app.models.fund import (
    ReliefCampaign,
    Donation,
    PaymentEvent,
    FundLedger,
    Disbursement,
    CampaignStatusEnum,
    DonationStatusEnum,
    LedgerEntryTypeEnum,
    DisbursementStatusEnum,
)

# 5-second in-memory cache for live fund summary
_SUMMARY_CACHE: Dict[str, Any] = {}
CACHE_TTL_SECONDS = 5.0

# Active SSE listeners for real-time fund update streaming
_SSE_SUBSCRIBERS: Set[asyncio.Queue] = set()


async def register_sse_subscriber() -> asyncio.Queue:
    """Registers a new SSE client queue."""
    q: asyncio.Queue = asyncio.Queue(maxsize=50)
    _SSE_SUBSCRIBERS.add(q)
    return q


async def unregister_sse_subscriber(q: asyncio.Queue) -> None:
    """Removes an active SSE client queue."""
    _SSE_SUBSCRIBERS.discard(q)


async def broadcast_fund_event(event_type: str, data: Dict[str, Any]) -> None:
    """Broadcasts an event message to all connected SSE subscribers."""
    dead_queues = set()
    message = {"event": event_type, "data": data}
    for q in _SSE_SUBSCRIBERS:
        try:
            q.put_nowait(message)
        except (asyncio.QueueFull, Exception):
            dead_queues.add(q)
    for dq in dead_queues:
        _SSE_SUBSCRIBERS.discard(dq)


async def setup_fund_ledger_triggers(conn: AsyncConnection) -> None:
    """
    Sets up database-level immutability triggers on fund_ledger.
    Prohibits UPDATE and DELETE operations at the database engine level.
    """
    # Detect dialect
    dialect_name = conn.dialect.name.lower()

    if "postgres" in dialect_name:
        # PostgreSQL Trigger
        await conn.execute(text("""
            CREATE OR REPLACE FUNCTION prevent_fund_ledger_modification()
            RETURNS TRIGGER AS $$
            BEGIN
                RAISE EXCEPTION 'fund_ledger is append-only: UPDATE and DELETE operations are strictly prohibited.';
            END;
            $$ LANGUAGE plpgsql;
        """))
        await conn.execute(text("""
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_fund_ledger_no_update_delete'
                ) THEN
                    CREATE TRIGGER trg_fund_ledger_no_update_delete
                    BEFORE UPDATE OR DELETE ON fund_ledger
                    FOR EACH ROW EXECUTE FUNCTION prevent_fund_ledger_modification();
                END IF;
            END $$;
        """))
    else:
        # SQLite Trigger (local development / testing fallback)
        await conn.execute(text("""
            CREATE TRIGGER IF NOT EXISTS trg_fund_ledger_no_update
            BEFORE UPDATE ON fund_ledger
            BEGIN
                SELECT RAISE(FAIL, 'fund_ledger is append-only: UPDATE operations are strictly prohibited.');
            END;
        """))
        await conn.execute(text("""
            CREATE TRIGGER IF NOT EXISTS trg_fund_ledger_no_delete
            BEFORE DELETE ON fund_ledger
            BEGIN
                SELECT RAISE(FAIL, 'fund_ledger is append-only: DELETE operations are strictly prohibited.');
            END;
        """))


def invalidate_fund_summary_cache(campaign_id: Optional[uuid.UUID] = None) -> None:
    """Invalidate summary cache when new ledger entries are committed."""
    cache_key = str(campaign_id) if campaign_id else "global"
    _SUMMARY_CACHE.pop(cache_key, None)
    _SUMMARY_CACHE.pop("global", None)


async def get_fund_summary(
    session: AsyncSession,
    campaign_id: Optional[uuid.UUID] = None,
    force_refresh: bool = False,
) -> Dict[str, Any]:
    """
    Computes public live fund totals strictly derived from fund_ledger.
    Cached in-memory for max 5 seconds to support high-concurrency public traffic.
    """
    cache_key = str(campaign_id) if campaign_id else "global"
    now = time.time()

    if not force_refresh and cache_key in _SUMMARY_CACHE:
        cached_time, cached_data = _SUMMARY_CACHE[cache_key]
        if now - cached_time < CACHE_TTL_SECONDS:
            return cached_data

    # 1. Total Raised (Donations in ledger)
    stmt_raised = select(func.coalesce(func.sum(FundLedger.amount_paisa), 0)).where(
        FundLedger.entry_type == LedgerEntryTypeEnum.DONATION.value
    )
    if campaign_id:
        stmt_raised = stmt_raised.where(FundLedger.campaign_id == campaign_id)

    # 2. Total Disbursed (absolute value of disbursement ledger entries)
    stmt_disbursed = select(func.coalesce(func.sum(-FundLedger.amount_paisa), 0)).where(
        FundLedger.entry_type == LedgerEntryTypeEnum.DISBURSEMENT.value
    )
    if campaign_id:
        stmt_disbursed = stmt_disbursed.where(FundLedger.campaign_id == campaign_id)

    # 3. Running Balance (sum of all ledger entries)
    stmt_balance = select(func.coalesce(func.sum(FundLedger.amount_paisa), 0))
    if campaign_id:
        stmt_balance = stmt_balance.where(FundLedger.campaign_id == campaign_id)

    # 4. Donor count (distinct donors or successful donations)
    stmt_donors = select(func.count(Donation.id)).where(
        Donation.status == DonationStatusEnum.SUCCEEDED.value
    )
    if campaign_id:
        stmt_donors = stmt_donors.where(Donation.campaign_id == campaign_id)

    # 5. Last donation timestamp
    stmt_last = select(func.max(Donation.completed_at)).where(
        Donation.status == DonationStatusEnum.SUCCEEDED.value
    )
    if campaign_id:
        stmt_last = stmt_last.where(Donation.campaign_id == campaign_id)

    # 6. Goal paisa
    if campaign_id:
        stmt_campaign = select(ReliefCampaign).where(ReliefCampaign.id == campaign_id)
        res_camp = await session.execute(stmt_campaign)
        camp = res_camp.scalar_one_or_none()
        goal_paisa = camp.goal_paisa if camp else None
    else:
        # Default General Fund Goal or sum of goals
        stmt_default = select(ReliefCampaign.goal_paisa).where(ReliefCampaign.is_default == True)
        res_goal = await session.execute(stmt_default)
        goal_paisa = res_goal.scalar_one_or_none() or 1000000000  # Default 1 Crore NPR (10,000,000 NPR in paisa)

    res_r = await session.execute(stmt_raised)
    total_raised_paisa = int(res_r.scalar_one())

    res_d = await session.execute(stmt_disbursed)
    total_disbursed_paisa = int(res_d.scalar_one())

    res_b = await session.execute(stmt_balance)
    balance_paisa = int(res_b.scalar_one())

    res_c = await session.execute(stmt_donors)
    donors_count = int(res_c.scalar_one())

    res_l = await session.execute(stmt_last)
    last_donation_at = res_l.scalar_one()

    # Progress percentage
    progress_pct = 0.0
    if goal_paisa and goal_paisa > 0:
        progress_pct = round(min(100.0, (total_raised_paisa / goal_paisa) * 100), 1)

    summary_data = {
        "total_raised_paisa": total_raised_paisa,
        "total_disbursed_paisa": total_disbursed_paisa,
        "balance_paisa": balance_paisa,
        "goal_paisa": goal_paisa,
        "progress_pct": progress_pct,
        "donors_count": donors_count,
        "last_donation_at": last_donation_at.isoformat() if last_donation_at else None,
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "demo_mode": settings.PAYMENT_MODE != "live",
    }

    _SUMMARY_CACHE[cache_key] = (now, summary_data)
    return summary_data


async def record_donation_credit(
    session: AsyncSession,
    donation: Donation,
    created_by: Optional[uuid.UUID] = None,
) -> FundLedger:
    """
    Append-only credit entry in fund_ledger when a donation succeeds.
    Positive amount_paisa.
    """
    entry = FundLedger(
        id=uuid.uuid4(),
        campaign_id=donation.campaign_id,
        entry_type=LedgerEntryTypeEnum.DONATION.value,
        amount_paisa=donation.amount_paisa,  # Positive
        donation_id=donation.id,
        disbursement_id=None,
        note=f"Donation {donation.reference} via {donation.provider.upper()}",
        created_by=created_by or donation.donor_user_id,
        created_at=datetime.now(timezone.utc),
    )
    session.add(entry)
    invalidate_fund_summary_cache(donation.campaign_id)
    return entry


async def record_disbursement_debit(
    session: AsyncSession,
    disbursement: Disbursement,
    approved_by: uuid.UUID,
) -> FundLedger:
    """
    Append-only debit entry in fund_ledger when a disbursement is paid.
    Negative amount_paisa.
    """
    entry = FundLedger(
        id=uuid.uuid4(),
        campaign_id=disbursement.campaign_id,
        entry_type=LedgerEntryTypeEnum.DISBURSEMENT.value,
        amount_paisa=-disbursement.amount_paisa,  # Negative
        donation_id=None,
        disbursement_id=disbursement.id,
        note=f"Disbursement for {disbursement.category.upper()}: {disbursement.purpose}",
        created_by=approved_by,
        created_at=datetime.now(timezone.utc),
    )
    session.add(entry)
    invalidate_fund_summary_cache(disbursement.campaign_id)
    return entry


async def record_refund_debit(
    session: AsyncSession,
    donation: Donation,
    admin_id: uuid.UUID,
    reason: str,
) -> FundLedger:
    """
    Compensating append-only refund entry in fund_ledger.
    Negative amount_paisa.
    """
    entry = FundLedger(
        id=uuid.uuid4(),
        campaign_id=donation.campaign_id,
        entry_type=LedgerEntryTypeEnum.REFUND.value,
        amount_paisa=-donation.amount_paisa,  # Negative
        donation_id=donation.id,
        disbursement_id=None,
        note=f"Refund for {donation.reference}: {reason}",
        created_by=admin_id,
        created_at=datetime.now(timezone.utc),
    )
    session.add(entry)
    invalidate_fund_summary_cache(donation.campaign_id)
    return entry


async def generate_donation_reference(session: AsyncSession) -> str:
    """
    Generates a unique, collision-resistant public donation reference.
    Format: DN-YYYY-XXXXXX (e.g., DN-2026-481920)
    """
    year = datetime.now(timezone.utc).year
    for _ in range(10):
        random_digits = secrets.randbelow(900000) + 100000  # 6-digit number
        candidate = f"DN-{year}-{random_digits}"
        stmt = select(Donation.id).where(Donation.reference == candidate)
        res = await session.execute(stmt)
        if not res.scalar_one_or_none():
            return candidate
    return f"DN-{year}-{uuid.uuid4().hex[:8].upper()}"


async def process_payment_verification(
    session: AsyncSession,
    provider_name: str,
    payload: Dict[str, Any],
) -> Tuple[Optional[Donation], bool, str]:
    """
    Idempotent payment verification and ledger accounting.
    1. Extracts reference from callback or payload.
    2. Loads donation with row locking.
    3. Idempotency guard: if already succeeded, returns immediately without re-crediting.
    4. Authoritatively verifies transaction with gateway provider.
    5. Validates amount and reference integrity.
    6. Appends immutable ledger entry in the same transaction.
    7. Invalidates summary cache and broadcasts update to SSE clients.
    """
    from app.services.payments.factory import get_payment_provider

    provider = get_payment_provider(provider_name)
    parsed = provider.parse_callback(payload)

    # Resolve reference from payload variations
    ref = (
        parsed.get("reference")
        or parsed.get("ref")
        or parsed.get("transaction_uuid")
        or parsed.get("purchase_order_id")
    )

    if not ref:
        return None, False, "Missing donation reference in gateway payload."

    # Row-lock the donation row where supported
    stmt = select(Donation).where(Donation.reference == ref)
    if "postgres" in session.bind.dialect.name.lower():
        stmt = stmt.with_for_update()

    res = await session.execute(stmt)
    donation = res.scalar_one_or_none()

    if not donation:
        return None, False, f"Donation with reference '{ref}' not found."

    # Idempotency check: if already processed and succeeded, do not duplicate
    if donation.status == DonationStatusEnum.SUCCEEDED.value:
        return donation, True, "Payment already verified and credited previously (idempotent)."

    # Log payment event before verification
    event = PaymentEvent(
        id=uuid.uuid4(),
        donation_id=donation.id,
        provider=provider_name,
        event_type="callback_received",
        payload={k: v for k, v in parsed.items() if "secret" not in k.lower()},
        signature_valid=True,
        created_at=datetime.now(timezone.utc),
    )
    session.add(event)

    try:
        verification = await provider.verify(donation, parsed)
    except Exception as e:
        donation.status = DonationStatusEnum.FLAGGED.value
        donation.failure_reason = f"Verification exception: {str(e)}"
        await session.commit()
        return donation, False, f"Verification failed: {str(e)}"

    v_status = verification.get("status")
    v_amount = verification.get("amount_paisa")
    v_txn_id = verification.get("provider_txn_id")

    if v_status == "paid":
        # Amount match assertion (integer paisa exact match)
        if v_amount != donation.amount_paisa:
            donation.status = DonationStatusEnum.FLAGGED.value
            donation.failure_reason = f"Amount mismatch: expected {donation.amount_paisa} paisa, gateway reported {v_amount} paisa."
            await session.commit()
            return donation, False, donation.failure_reason

        donation.status = DonationStatusEnum.SUCCEEDED.value
        donation.provider_txn_id = v_txn_id or f"TXN-{secrets.token_hex(6).upper()}"
        donation.completed_at = datetime.now(timezone.utc)

        # Append-only ledger credit in the exact same transaction
        await record_donation_credit(session, donation)
        await session.commit()

        # Invalidate cache and broadcast live update
        invalidate_fund_summary_cache(donation.campaign_id)
        summary = await get_fund_summary(session, donation.campaign_id, force_refresh=True)
        await broadcast_fund_event("donation_succeeded", {
            "reference": donation.reference,
            "display_name": "Anonymous" if donation.is_anonymous else (donation.donor_name or "Well-wisher"),
            "amount_paisa": donation.amount_paisa,
            "amount_npr": donation.amount_paisa / 100.0,
            "summary": summary,
        })

        return donation, True, "Payment successfully verified and credited to fund ledger."

    elif v_status == "pending":
        donation.status = DonationStatusEnum.PENDING.value
        await session.commit()
        return donation, False, "Payment is pending gateway settlement."

    else:
        donation.status = DonationStatusEnum.FAILED.value
        donation.failure_reason = verification.get("raw", {}).get("reason", "Gateway reported failed payment.")
        await session.commit()
        return donation, False, f"Payment failed: {donation.failure_reason}"


async def expire_abandoned_donations(session: AsyncSession) -> int:
    """
    Marks 'initiated' donations older than 30 minutes as 'expired'.
    Expired donations are never counted in totals.
    """
    cutoff = datetime.now(timezone.utc) - timedelta(minutes=30)
    stmt = (
        update(Donation)
        .where(
            Donation.status == DonationStatusEnum.INITIATED.value,
            Donation.created_at < cutoff,
        )
        .values(
            status=DonationStatusEnum.EXPIRED.value,
            failure_reason="Donation checkout abandoned after 30 minutes."
        )
    )
    res = await session.execute(stmt)
    await session.commit()
    return res.rowcount or 0


async def reconcile_fund_balances(session: AsyncSession) -> Dict[str, Any]:
    """
    Audits the mathematical consistency of the append-only ledger:
    Ledger Balance = Sum(Succeeded Donations) - Sum(Paid Disbursements) - Sum(Refunds)
    """
    # 1. Ledger sums
    stmt_ledger_bal = select(func.coalesce(func.sum(FundLedger.amount_paisa), 0))
    stmt_ledger_cred = select(func.coalesce(func.sum(FundLedger.amount_paisa), 0)).where(
        FundLedger.entry_type == LedgerEntryTypeEnum.DONATION.value
    )
    stmt_ledger_deb = select(func.coalesce(func.sum(-FundLedger.amount_paisa), 0)).where(
        FundLedger.entry_type == LedgerEntryTypeEnum.DISBURSEMENT.value
    )

    r_bal = (await session.execute(stmt_ledger_bal)).scalar_one()
    r_cred = (await session.execute(stmt_ledger_cred)).scalar_one()
    r_deb = (await session.execute(stmt_ledger_deb)).scalar_one()

    # 2. Source table sums
    stmt_don_sum = select(func.coalesce(func.sum(Donation.amount_paisa), 0)).where(
        Donation.status == DonationStatusEnum.SUCCEEDED.value
    )
    stmt_disb_sum = select(func.coalesce(func.sum(Disbursement.amount_paisa), 0)).where(
        Disbursement.status == DisbursementStatusEnum.PAID.value
    )

    r_don = (await session.execute(stmt_don_sum)).scalar_one()
    r_disb = (await session.execute(stmt_disb_sum)).scalar_one()

    calculated_balance = int(r_don) - int(r_disb)
    difference = int(r_bal) - calculated_balance
    is_balanced = (difference == 0)

    return {
        "ledger_balance_paisa": int(r_bal),
        "ledger_raised_paisa": int(r_cred),
        "ledger_disbursed_paisa": int(r_deb),
        "donations_succeeded_sum_paisa": int(r_don),
        "disbursements_paid_sum_paisa": int(r_disb),
        "calculated_balance_paisa": calculated_balance,
        "difference_paisa": difference,
        "is_balanced": is_balanced,
        "status": "BALANCED" if is_balanced else "DISCREPANCY_DETECTED",
        "inspected_at": datetime.now(timezone.utc).isoformat(),
    }
