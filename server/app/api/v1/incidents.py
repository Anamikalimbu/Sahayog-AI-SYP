import os
import uuid
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks, status
from sqlalchemy import select, func, or_, desc, asc
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.core.rbac import require_coordinator, require_any_authenticated
from app.db.session import get_db
from app.models.incident import (
    Incident,
    IncidentMedia,
    IncidentStatusEnum,
    VerificationStateEnum,
    PriorityLabelEnum,
    AIStatusEnum,
)
from app.models.user import User, RoleEnum
from app.schemas.incident import (
    IncidentCreate,
    IncidentUpdate,
    IncidentOut,
    IncidentMapItem,
    DuplicateCandidateOut,
)
from app.schemas.common import PaginatedResponse, MessageResponse
from app.services.incidents import generate_public_id, compute_preliminary_score
from app.services.audit import log_audit_event
from app.services.ai.pipeline import process_incident_ai
from app.services.duplicates import find_duplicate_candidates, merge_incidents
from app.services.matching import recommend_volunteers_and_resources

router = APIRouter(prefix="/incidents", tags=["Incidents"])


@router.post("", response_model=IncidentOut, status_code=status.HTTP_201_CREATED)
async def create_incident(
    data: IncidentCreate,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Submit a crisis report with idempotency on client_uuid and background AI processing."""
    # 1. Check idempotency if client_uuid provided
    if data.client_uuid:
        existing = await db.execute(
            select(Incident)
            .options(selectinload(Incident.media))
            .where(Incident.client_uuid == data.client_uuid)
        )
        existing_incident = existing.scalar_one_or_none()
        if existing_incident:
            return IncidentOut.model_validate(existing_incident)

    # 2. Sequential public ID
    public_id = await generate_public_id(db)

    # 3. Compute preliminary deterministic priority score
    crisis_type = data.crisis_type or "other"
    score, label, factors = compute_preliminary_score(
        crisis_type=crisis_type,
        people_affected=data.people_affected,
        immediate_needs=data.immediate_needs,
        vulnerable_groups=data.vulnerable_groups
    )

    title = data.title or (
        f"{crisis_type.capitalize()} crisis at {data.location_text[:40]}"
        if len(data.location_text) > 5 else data.description[:50]
    )

    new_incident = Incident(
        public_id=public_id,
        reporter_id=current_user.id,
        source="pwa" if data.client_uuid else "web",
        raw_text=data.description,
        original_language="ne",
        normalized_text=data.description,
        title=title,
        crisis_type=crisis_type,
        people_affected=data.people_affected,
        immediate_needs=data.immediate_needs,
        vulnerable_groups=data.vulnerable_groups,
        latitude=data.latitude or 26.8378,
        longitude=data.longitude or 87.1592,
        location_text=data.location_text,
        district=data.district,
        contact_phone=data.contact_phone or current_user.phone,
        status=IncidentStatusEnum.REPORTED.value,
        verification_state=VerificationStateEnum.UNVERIFIED.value,
        priority_score=score,
        priority_label=label,
        priority_factors=factors,
        ai_confidence=0.85,
        ai_status=AIStatusEnum.PENDING.value,
        is_draft=data.is_draft,
        client_uuid=data.client_uuid,
    )
    db.add(new_incident)
    await db.flush()

    for media_url in (data.media_urls or []):
        if not media_url:
            continue
        ext = os.path.splitext(media_url)[1].lower()
        mime_map = {
            ".png": "image/png",
            ".webp": "image/webp",
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
        }
        mime = mime_map.get(ext, "image/jpeg")
        media_row = IncidentMedia(
            incident_id=new_incident.id,
            file_path=media_url,
            mime_type=mime,
            kind="image",
            uploaded_by=current_user.id
        )
        db.add(media_row)

    await log_audit_event(
        db=db,
        action="incident_reported",
        entity_type="incident",
        entity_id=new_incident.id,
        actor_id=current_user.id,
        after={"public_id": new_incident.public_id, "priority_score": score, "media_count": len(data.media_urls or [])}
    )
    await db.commit()

    # Re-fetch with media relation loaded
    res = await db.execute(
        select(Incident)
        .options(selectinload(Incident.media))
        .where(Incident.id == new_incident.id)
    )
    saved_incident = res.scalar_one()

    # Queue AI processing in background
    background_tasks.add_task(process_incident_ai, saved_incident.id)

    return IncidentOut.model_validate(saved_incident)


@router.get("", response_model=PaginatedResponse[IncidentOut])
async def list_incidents(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    crisis_type: Optional[str] = None,
    status: Optional[str] = None,
    verification_state: Optional[str] = None,
    urgency: Optional[str] = None,
    district: Optional[str] = None,
    q: Optional[str] = None,
    is_draft: bool = False,
    sort_by: str = Query("priority", pattern="^(priority|created|status)$"),
    sort_order: str = Query("desc", pattern="^(asc|desc)$"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """List incidents with role filtering (citizens see own reports, coordinators/admins see all)."""
    query = select(Incident).options(selectinload(Incident.media)).where(Incident.is_draft == is_draft)

    # Role-based visibility
    if current_user.role == RoleEnum.CITIZEN:
        query = query.where(Incident.reporter_id == current_user.id)

    # Filter params
    if crisis_type and crisis_type != "all":
        query = query.where(Incident.crisis_type == crisis_type.lower())
    if status and status != "all":
        query = query.where(Incident.status == status.lower())
    if verification_state and verification_state != "all":
        query = query.where(Incident.verification_state == verification_state.lower())
    if urgency and urgency != "all":
        query = query.where(Incident.priority_label == urgency.lower())
    if district and district != "all":
        query = query.where(Incident.district == district)
    if q:
        search = f"%{q.lower()}%"
        query = query.where(
            or_(
                func.lower(Incident.title).like(search),
                func.lower(Incident.public_id).like(search),
                func.lower(Incident.location_text).like(search),
                func.lower(Incident.raw_text).like(search),
            )
        )

    # Count total
    count_query = select(func.count()).select_from(query.subquery())
    total_res = await db.execute(count_query)
    total = total_res.scalar_one()

    # Sorting
    sort_column = Incident.priority_score if sort_by == "priority" else Incident.created_at
    if sort_order == "asc":
        query = query.order_by(asc(sort_column))
    else:
        query = query.order_by(desc(sort_column))

    query = query.offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)
    incidents = result.scalars().all()

    total_pages = (total + page_size - 1) // page_size if total > 0 else 1

    return PaginatedResponse(
        items=[IncidentOut.model_validate(inc) for inc in incidents],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages
    )


@router.get("/map", response_model=List[IncidentMapItem])
async def get_incident_map_points(
    db: AsyncSession = Depends(get_db)
):
    """Retrieve lightweight incident markers for map display (Public / Coordinators)."""
    query = select(Incident).where(Incident.is_draft == False).order_by(desc(Incident.priority_score)).limit(100)
    result = await db.execute(query)
    incidents = result.scalars().all()
    return [IncidentMapItem.model_validate(i) for i in incidents]


@router.get("/track/{public_id}", response_model=IncidentOut)
async def track_incident_by_public_id(
    public_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Public / Citizen endpoint to track an incident report by SG-xxxx code."""
    query = (
        select(Incident)
        .options(selectinload(Incident.media))
        .where(func.upper(Incident.public_id) == public_id.strip().upper())
    )
    result = await db.execute(query)
    incident = result.scalar_one_or_none()
    if not incident:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Report with ID '{public_id}' not found. Please verify the code (e.g. SG-0001)."
        )
    return IncidentOut.model_validate(incident)


@router.get("/duplicates/candidates", response_model=List[DuplicateCandidateOut])
async def list_duplicate_candidates(
    current_user: User = Depends(require_coordinator),
    db: AsyncSession = Depends(get_db)
):
    """Retrieve spatial & textual duplicate incident candidate pairs for coordinator triage."""
    candidates = await find_duplicate_candidates(db)
    return candidates


@router.post("/{primary_id}/merge/{duplicate_id}", response_model=IncidentOut)
async def merge_duplicate_incidents(
    primary_id: uuid.UUID,
    duplicate_id: uuid.UUID,
    current_user: User = Depends(require_coordinator),
    db: AsyncSession = Depends(get_db)
):
    """Coordinator merges duplicate report into primary incident report."""
    try:
        merged_incident = await merge_incidents(
            db=db,
            primary_id=primary_id,
            duplicate_id=duplicate_id,
            coordinator_user_id=current_user.id
        )
        return IncidentOut.model_validate(merged_incident)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/{incident_id}/reprocess-ai", response_model=IncidentOut)
async def trigger_reprocess_ai(
    incident_id: uuid.UUID,
    current_user: User = Depends(require_coordinator),
    db: AsyncSession = Depends(get_db)
):
    """Manually re-run the AI extraction and priority scoring pipeline for an incident."""
    updated = await process_incident_ai(incident_id)
    if not updated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Incident not found or AI processing failed."
        )
    return IncidentOut.model_validate(updated)


@router.get("/{incident_id}", response_model=IncidentOut)
async def get_incident_detail(
    incident_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get full incident details by UUID or public ID."""
    query = select(Incident).options(selectinload(Incident.media))
    try:
        uuid_val = uuid.UUID(incident_id)
        query = query.where(Incident.id == uuid_val)
    except ValueError:
        query = query.where(func.upper(Incident.public_id) == incident_id.strip().upper())

    result = await db.execute(query)
    incident = result.scalar_one_or_none()

    if not incident:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found.")

    # Citizens can only view their own incident details
    if current_user.role == RoleEnum.CITIZEN and incident.reporter_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    return IncidentOut.model_validate(incident)


@router.get("/{incident_id}/recommendations")
async def get_incident_dispatch_recommendations(
    incident_id: uuid.UUID,
    current_user: User = Depends(require_coordinator),
    db: AsyncSession = Depends(get_db)
):
    """Retrieve rule-based ranked volunteer and resource recommendations for incident dispatch."""
    try:
        recommendations = await recommend_volunteers_and_resources(db, incident_id)
        return recommendations
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))



@router.patch("/{incident_id}", response_model=IncidentOut)
async def update_incident(
    incident_id: uuid.UUID,
    data: IncidentUpdate,
    current_user: User = Depends(require_coordinator),
    db: AsyncSession = Depends(get_db)
):
    """Coordinator / Admin endpoint to edit incident fields and notes."""
    result = await db.execute(select(Incident).options(selectinload(Incident.media)).where(Incident.id == incident_id))
    incident = result.scalar_one_or_none()
    if not incident:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found.")

    before_dict = {
        "title": incident.title,
        "crisis_type": incident.crisis_type,
        "people_affected": incident.people_affected,
        "coordinator_notes": incident.coordinator_notes,
        "status": incident.status,
    }

    if data.title is not None:
        incident.title = data.title
    if data.crisis_type is not None:
        incident.crisis_type = data.crisis_type
    if data.people_affected is not None:
        incident.people_affected = data.people_affected
    if data.immediate_needs is not None:
        incident.immediate_needs = data.immediate_needs
    if data.vulnerable_groups is not None:
        incident.vulnerable_groups = data.vulnerable_groups
    if data.location_text is not None:
        incident.location_text = data.location_text
    if data.district is not None:
        incident.district = data.district
    if data.coordinator_notes is not None:
        incident.coordinator_notes = data.coordinator_notes
    if data.status is not None:
        incident.status = data.status
    if data.verification_state is not None:
        incident.verification_state = data.verification_state

    await log_audit_event(
        db=db,
        action="incident_updated_by_coordinator",
        entity_type="incident",
        entity_id=incident.id,
        actor_id=current_user.id,
        before=before_dict,
        after={
            "title": incident.title,
            "crisis_type": incident.crisis_type,
            "coordinator_notes": incident.coordinator_notes
        }
    )
    await db.commit()
    await db.refresh(incident)

    return IncidentOut.model_validate(incident)


@router.post("/{incident_id}/verify", response_model=IncidentOut)
async def verify_incident(
    incident_id: uuid.UUID,
    current_user: User = Depends(require_coordinator),
    db: AsyncSession = Depends(get_db)
):
    """Coordinator confirms verification of an incident report."""
    result = await db.execute(select(Incident).options(selectinload(Incident.media)).where(Incident.id == incident_id))
    incident = result.scalar_one_or_none()
    if not incident:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found.")

    incident.verification_state = VerificationStateEnum.VERIFIED.value
    incident.status = IncidentStatusEnum.VERIFIED.value

    # Recompute priority score with verified factor = 1.0 (10 points contribution)
    if incident.priority_factors and "verification" in incident.priority_factors:
        incident.priority_factors["verification"]["value"] = "verified"
        incident.priority_factors["verification"]["contribution"] = 10.0
        incident.priority_score = min(100.0, incident.priority_score + 7.0)

    await log_audit_event(
        db=db,
        action="incident_verified",
        entity_type="incident",
        entity_id=incident.id,
        actor_id=current_user.id
    )
    await db.commit()
    await db.refresh(incident)

    return IncidentOut.model_validate(incident)


@router.post("/{incident_id}/reject", response_model=IncidentOut)
async def reject_incident(
    incident_id: uuid.UUID,
    current_user: User = Depends(require_coordinator),
    db: AsyncSession = Depends(get_db)
):
    """Coordinator marks an incident report as rejected/invalid."""
    result = await db.execute(select(Incident).options(selectinload(Incident.media)).where(Incident.id == incident_id))
    incident = result.scalar_one_or_none()
    if not incident:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found.")

    incident.verification_state = VerificationStateEnum.REJECTED.value
    incident.status = IncidentStatusEnum.REJECTED.value

    await log_audit_event(
        db=db,
        action="incident_rejected",
        entity_type="incident",
        entity_id=incident.id,
        actor_id=current_user.id
    )
    await db.commit()
    await db.refresh(incident)

    return IncidentOut.model_validate(incident)

