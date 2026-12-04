import hashlib
import time
from collections import defaultdict
from datetime import datetime, timezone, timedelta
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from sqlalchemy import select, func, and_, or_
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.models.incident import Incident, VerificationStateEnum, IncidentStatusEnum
from app.models.resource import Resource, ResourceAvailabilityEnum
from app.models.public import Alert, SafetyTip, EmergencyContact, ContactMessage
from app.schemas.public import (
    PublicStatsResponse,
    PublicMapCollection,
    PublicMapFeature,
    PublicMapGeometry,
    PublicMapFeatureProperties,
    PublicAlertItem,
    PublicSafetyTipItem,
    PublicEmergencyContactItem,
    ContactMessageCreate,
    ContactMessageResponse,
)

router = APIRouter(prefix="/public", tags=["Public"])

# In-memory IP rate limiter for public contact form: max 5 requests per IP per 10 minutes
_IP_REQUEST_LOG = defaultdict(list)
RATE_LIMIT_WINDOW_SECONDS = 600
MAX_REQUESTS_PER_WINDOW = 5


def check_rate_limit(request: Request):
    client_ip = request.client.host if request.client else "127.0.0.1"
    now = time.time()
    timestamps = [ts for ts in _IP_REQUEST_LOG[client_ip] if now - ts < RATE_LIMIT_WINDOW_SECONDS]
    if len(timestamps) >= MAX_REQUESTS_PER_WINDOW:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many contact messages sent from this device. Please try again later."
        )
    timestamps.append(now)
    _IP_REQUEST_LOG[client_ip] = timestamps
    return client_ip


@router.get("/stats", response_model=PublicStatsResponse)
async def get_public_stats(
    response: Response,
    db: AsyncSession = Depends(get_db)
):
    """Aggregated public crisis coordination statistics with 30s cache."""
    response.headers["Cache-Control"] = "public, max-age=30"

    # Active incidents: reported, verified, assigned, in_progress
    active_stmt = select(func.count(Incident.id)).where(
        Incident.status.in_([
            IncidentStatusEnum.REPORTED.value,
            IncidentStatusEnum.VERIFIED.value,
            IncidentStatusEnum.ASSIGNED.value,
            IncidentStatusEnum.IN_PROGRESS.value,
        ])
    )
    active_res = await db.execute(active_stmt)
    active_count = active_res.scalar() or 0

    # Resolved today
    now_utc = datetime.now(timezone.utc)
    start_of_day = now_utc.replace(hour=0, minute=0, second=0, microsecond=0)
    resolved_stmt = select(func.count(Incident.id)).where(
        and_(
            Incident.status == IncidentStatusEnum.RESOLVED.value,
            Incident.updated_at >= start_of_day
        )
    )
    resolved_res = await db.execute(resolved_stmt)
    resolved_today_count = resolved_res.scalar() or 0

    # Resources available (stock items currently active and available)
    resources_stmt = select(func.count(Resource.id)).where(
        and_(
            Resource.is_active == True,
            Resource.availability == ResourceAvailabilityEnum.AVAILABLE.value,
            Resource.quantity > Resource.allocated_quantity
        )
    )
    resources_res = await db.execute(resources_stmt)
    resources_available_count = resources_res.scalar() or 0

    return PublicStatsResponse(
        active_incidents=active_count,
        resolved_today=resolved_today_count,
        resources_available=resources_available_count,
        updated_at=now_utc,
        demo_mode=True
    )


@router.get("/map", response_model=PublicMapCollection)
async def get_public_map(
    response: Response,
    db: AsyncSession = Depends(get_db)
):
    """GeoJSON FeatureCollection of verified, active incidents with coordinates rounded to ~500m for privacy."""
    response.headers["Cache-Control"] = "public, max-age=30"

    stmt = select(
        Incident.id,
        Incident.public_id,
        Incident.crisis_type,
        Incident.district,
        Incident.priority_label,
        Incident.latitude,
        Incident.longitude,
        Incident.created_at,
    ).where(
        and_(
            Incident.verification_state == VerificationStateEnum.VERIFIED.value,
            Incident.status.in_([
                IncidentStatusEnum.REPORTED.value,
                IncidentStatusEnum.VERIFIED.value,
                IncidentStatusEnum.ASSIGNED.value,
                IncidentStatusEnum.IN_PROGRESS.value,
            ])
        )
    )
    res = await db.execute(stmt)
    incidents = res.all()

    features = []
    GRID_STEP = 0.005  # ~500m precision snapping

    for inc in incidents:
        # Snap coordinates to ~500m grid for privacy
        snapped_lat = round(round(inc.latitude / GRID_STEP) * GRID_STEP, 4)
        snapped_lon = round(round(inc.longitude / GRID_STEP) * GRID_STEP, 4)

        features.append(
            PublicMapFeature(
                geometry=PublicMapGeometry(
                    coordinates=[snapped_lon, snapped_lat]
                ),
                properties=PublicMapFeatureProperties(
                    id=f"INC-{str(inc.id)[:8]}",
                    crisis_type=inc.crisis_type,
                    district=inc.district,
                    severity_label=inc.priority_label,
                    created_at=inc.created_at
                )
            )
        )

    return PublicMapCollection(features=features)


@router.get("/alerts", response_model=List[PublicAlertItem])
async def get_public_alerts(
    response: Response,
    district: Optional[str] = Query(None, description="Filter by district name"),
    limit: int = Query(10, ge=1, le=50),
    db: AsyncSession = Depends(get_db)
):
    """Public emergency alerts list."""
    response.headers["Cache-Control"] = "public, max-age=30"

    now_utc = datetime.now(timezone.utc)
    stmt = select(Alert).where(
        Alert.status == "published",
        or_(Alert.expires_at.is_(None), Alert.expires_at > now_utc),
    )
    if district:
        stmt = stmt.where(Alert.district.ilike(f"%{district}%"))

    stmt = stmt.order_by(Alert.created_at.desc()).limit(limit)
    res = await db.execute(stmt)
    alerts = res.scalars().all()

    return [
        PublicAlertItem(
            id=a.id,
            level=a.level,
            title=a.title,
            title_ne=a.title_ne,
            body=a.body,
            body_ne=a.body_ne,
            district=a.district,
            source=a.source,
            reviewed_by=a.reviewed_by,
            reviewed_at=a.reviewed_at,
            created_at=a.created_at,
            expires_at=a.expires_at,
        )
        for a in alerts
    ]


@router.get("/safety-tips", response_model=List[PublicSafetyTipItem])
async def get_public_safety_tips(
    response: Response,
    hazard: Optional[str] = Query(None, description="Filter by hazard: flood, landslide, earthquake, fire"),
    db: AsyncSession = Depends(get_db)
):
    """Public safety tips checklist."""
    response.headers["Cache-Control"] = "public, max-age=60"

    stmt = select(SafetyTip)
    if hazard and hazard.lower() != "all":
        stmt = stmt.where(SafetyTip.hazard == hazard.lower())

    stmt = stmt.order_by(SafetyTip.order_num.asc(), SafetyTip.created_at.asc())
    res = await db.execute(stmt)
    tips = res.scalars().all()

    return [
        PublicSafetyTipItem(
            id=t.id,
            hazard=t.hazard,
            text_en=t.text_en,
            text_ne=t.text_ne,
            category=t.category,
            order_num=t.order_num,
        )
        for t in tips
    ]


@router.get("/emergency-contacts", response_model=List[PublicEmergencyContactItem])
async def get_public_emergency_contacts(
    response: Response,
    db: AsyncSession = Depends(get_db)
):
    """Official Nepal emergency hotlines (100, 101, 102)."""
    response.headers["Cache-Control"] = "public, max-age=3600"

    stmt = select(EmergencyContact).order_by(EmergencyContact.order_num.asc())
    res = await db.execute(stmt)
    contacts = res.scalars().all()

    return [
        PublicEmergencyContactItem(
            id=c.id,
            name_en=c.name_en,
            name_ne=c.name_ne,
            number=c.number,
            description_en=c.description_en,
            description_ne=c.description_ne,
            is_toll_free=c.is_toll_free,
            order_num=c.order_num,
        )
        for c in contacts
    ]


@router.post("/contact", status_code=status.HTTP_201_CREATED, response_model=ContactMessageResponse)
async def submit_contact_form(
    payload: ContactMessageCreate,
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    """Public contact submission with honeypot trap, IP rate-limiting, and privacy hashing."""
    # Honeypot detection: bots fill hidden fields; silently accept without saving
    if payload.honeypot:
        return ContactMessageResponse(
            success=True,
            message="Your message has been sent successfully."
        )

    # Check IP rate limit
    client_ip = check_rate_limit(request)
    ip_hash = hashlib.sha256(client_ip.encode("utf-8")).hexdigest()[:16]

    # Save message
    msg = ContactMessage(
        name=payload.name.strip(),
        email=payload.email.strip().lower(),
        message=payload.message.strip(),
        ip_hash=ip_hash,
        status="unread"
    )
    db.add(msg)
    await db.commit()

    return ContactMessageResponse(
        success=True,
        message="Thank you for reaching out. The Sahayog AI coordination team will review your message."
    )
