import hashlib
from datetime import datetime, timezone
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_

from app.core.config import settings
from app.db.session import get_db
from app.models.public import (
    Incident,
    Resource,
    Alert,
    SafetyTip,
    EmergencyContact,
    ContactMessage,
)
from app.schemas.public import (
    PublicStats,
    PublicIncidentGeoJSON,
    IncidentFeature,
    IncidentGeometry,
    IncidentProperties,
    AlertRead,
    SafetyTipRead,
    EmergencyContactRead,
    ContactMessageCreate,
)
from app.services.rate_limit import limiter

router = APIRouter()


@router.get(
    "/stats",
    response_model=PublicStats,
    summary="Get aggregated public crisis stats",
)
@limiter.limit(settings.RATE_LIMIT_PUBLIC)
async def get_public_stats(
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    response.headers["Cache-Control"] = "public, max-age=30"

    now = datetime.now(timezone.utc)
    today_start = datetime(now.year, now.month, now.day, tzinfo=timezone.utc)

    # Active incidents (reported, verified, or in_progress)
    active_count_res = await db.execute(
        select(func.count(Incident.id)).where(
            Incident.status.in_(["reported", "verified", "in_progress"])
        )
    )
    active_incidents = active_count_res.scalar() or 0

    # Resolved today
    resolved_count_res = await db.execute(
        select(func.count(Incident.id)).where(
            and_(
                Incident.status == "resolved",
                Incident.resolved_at >= today_start,
            )
        )
    )
    resolved_today = resolved_count_res.scalar() or 0

    # Available resources sum
    resources_res = await db.execute(
        select(func.sum(Resource.quantity)).where(
            and_(Resource.is_active.is_(True), Resource.availability == "available")
        )
    )
    resources_available = resources_res.scalar() or 0

    return PublicStats(
        active_incidents=active_incidents,
        resolved_today=resolved_today,
        resources_available=resources_available,
        updated_at=now,
        demo_mode=True,
    )


@router.get(
    "/map",
    response_model=PublicIncidentGeoJSON,
    summary="Get verified incidents GeoJSON for public map",
)
@limiter.limit(settings.RATE_LIMIT_PUBLIC)
async def get_public_map(
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    """
    Returns anonymised, verified active incidents for the public crisis map.
    Coordinates are rounded to ~500m (3 decimal places) to preserve privacy.
    Zero personally identifiable information or full text reports are returned.
    """
    response.headers["Cache-Control"] = "public, max-age=30"

    query = select(Incident).where(
        and_(
            Incident.verification_state == "verified",
            Incident.status.in_(["verified", "in_progress"]),
        )
    )
    result = await db.execute(query)
    incidents = result.scalars().all()

    features = []
    for inc in incidents:
        # Round coordinates to 3 decimal places (~110m - 500m fuzzing for privacy protection)
        lat_rounded = round(inc.latitude, 3)
        lon_rounded = round(inc.longitude, 3)

        feature = IncidentFeature(
            type="Feature",
            geometry=IncidentGeometry(
                type="Point",
                coordinates=[lon_rounded, lat_rounded],
            ),
            properties=IncidentProperties(
                id=str(inc.id),
                crisis_type=inc.crisis_type,
                district=inc.district,
                severity_label=inc.severity_label,
                created_at=inc.created_at,
            ),
        )
        features.append(feature)

    return PublicIncidentGeoJSON(type="FeatureCollection", features=features)


@router.get(
    "/alerts",
    response_model=List[AlertRead],
    summary="Get active emergency and hazard alerts",
)
@limiter.limit(settings.RATE_LIMIT_PUBLIC)
async def get_public_alerts(
    request: Request,
    response: Response,
    limit: int = Query(6, ge=1, le=50),
    district: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
):
    response.headers["Cache-Control"] = "public, max-age=30"

    query = select(Alert).where(Alert.is_active.is_(True))
    if district:
        query = query.where(Alert.district.ilike(f"%{district}%"))

    query = query.order_by(Alert.created_at.desc()).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@router.get(
    "/safety-tips",
    response_model=List[SafetyTipRead],
    summary="Get bilingual disaster safety tips checklist",
)
@limiter.limit(settings.RATE_LIMIT_PUBLIC)
async def get_public_safety_tips(
    request: Request,
    response: Response,
    hazard: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
):
    response.headers["Cache-Control"] = "public, max-age=300"

    query = select(SafetyTip).where(SafetyTip.is_active.is_(True))
    if hazard:
        query = query.where(SafetyTip.hazard == hazard.lower())

    result = await db.execute(query)
    return result.scalars().all()


@router.get(
    "/emergency-contacts",
    response_model=List[EmergencyContactRead],
    summary="Get verified emergency response contacts",
)
@limiter.limit(settings.RATE_LIMIT_PUBLIC)
async def get_public_emergency_contacts(
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    response.headers["Cache-Control"] = "public, max-age=3600"

    result = await db.execute(
        select(EmergencyContact)
        .where(EmergencyContact.is_active.is_(True))
        .order_by(EmergencyContact.priority.asc())
    )
    return result.scalars().all()


@router.post(
    "/contact",
    status_code=status.HTTP_201_CREATED,
    summary="Submit public contact message",
)
@limiter.limit("5/minute")
async def submit_contact_message(
    request: Request,
    payload: ContactMessageCreate,
    db: AsyncSession = Depends(get_db),
):
    # Honeypot validation
    if payload.website_url:
        # Silent success for bots without storing spam
        return {"message": "Thank you for reaching out. We will get back to you shortly."}

    client_ip = request.client.host if request.client else "unknown"
    ip_hash = hashlib.sha256(client_ip.encode("utf-8")).hexdigest()

    contact_msg = ContactMessage(
        id=uuid.uuid4(),
        name=payload.name,
        email=payload.email.lower(),
        message=payload.message,
        ip_hash=ip_hash,
        status="unread",
    )
    db.add(contact_msg)
    await db.commit()

    return {"message": "Your message has been received. Thank you for contacting Sahayog AI."}
