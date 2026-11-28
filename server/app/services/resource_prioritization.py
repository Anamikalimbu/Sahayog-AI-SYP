import uuid
import logging
from typing import List, Dict, Any, Optional
from sqlalchemy import select, or_, and_, func
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.incident import Incident, IncidentStatusEnum
from app.models.resource import Resource, ResourceTypeEnum
from app.services.duplicates import haversine_distance_meters
from app.services.matching import NEED_TO_RESOURCE_MAP
from app.services.audit import log_audit_event
from app.services.notifications.dispatcher import dispatch_notification

logger = logging.getLogger(__name__)

# Severity multipliers for crisis types
CRISIS_SEVERITY_WEIGHT = {
    "flood": 1.25,
    "landslide": 1.30,
    "earthquake": 1.40,
    "fire": 1.20,
    "medical": 1.35,
    "other": 1.0,
}

# Need urgency weights
NEED_URGENCY_WEIGHT = {
    "rescue": 1.35,
    "boat": 1.30,
    "medical": 1.40,
    "medicine": 1.40,
    "clean water": 1.25,
    "water": 1.25,
    "food": 1.15,
    "shelter": 1.20,
    "equipment": 1.10,
}


async def compute_resource_prioritization(db: AsyncSession) -> Dict[str, Any]:
    """AI-driven resource prioritization engine that evaluates active crisis incidents,
    immediate needs, casualty risks, and depot proximity to prioritize resource allocation.
    """
    # 1. Fetch active, unclosed incidents
    active_statuses = [
        IncidentStatusEnum.REPORTED.value,
        IncidentStatusEnum.VERIFIED.value,
        IncidentStatusEnum.ASSIGNED.value,
        IncidentStatusEnum.IN_PROGRESS.value,
    ]
    inc_stmt = (
        select(Incident)
        .where(
            Incident.status.in_(active_statuses),
            Incident.is_draft == False,
        )
        .order_by(Incident.priority_score.desc())
    )
    inc_res = await db.execute(inc_stmt)
    incidents = inc_res.scalars().all()

    # 2. Fetch all active resources
    res_stmt = select(Resource).where(Resource.is_active == True)
    res_res = await db.execute(res_stmt)
    all_resources = res_res.scalars().all()

    # Resource lookup maps
    resource_by_id = {r.id: r for r in all_resources}
    resources_by_category: Dict[str, List[Resource]] = {}
    for r in all_resources:
        cat = (r.resource_type or "").lower()
        resources_by_category.setdefault(cat, []).append(r)

    prioritized_allocations = []
    demand_aggregation: Dict[str, Dict[str, float]] = {}

    for inc in incidents:
        inc_needs = inc.immediate_needs or []
        people = inc.people_affected or 5
        base_priority = inc.priority_score or 50.0
        crisis_weight = CRISIS_SEVERITY_WEIGHT.get((inc.crisis_type or "").lower(), 1.0)
        has_vulnerable = len(inc.vulnerable_groups or []) > 0

        for need in inc_needs:
            need_lower = need.lower()
            target_categories = NEED_TO_RESOURCE_MAP.get(need_lower, [need_lower])
            need_mult = NEED_URGENCY_WEIGHT.get(need_lower, 1.0)

            # Track demands
            primary_cat = target_categories[0] if target_categories else "other"
            if primary_cat not in demand_aggregation:
                demand_aggregation[primary_cat] = {
                    "needed_quantity": 0.0,
                    "incident_count": 0,
                    "critical_count": 0,
                }
            demand_aggregation[primary_cat]["incident_count"] += 1

            # Estimate required units based on category & people
            if primary_cat == "water":
                est_units = max(10, people * 2)
            elif primary_cat == "food":
                est_units = max(5, people)
            elif primary_cat == "medicine":
                est_units = max(5, people // 2)
            elif primary_cat == "vehicle":
                est_units = max(1, people // 15)
            elif primary_cat == "shelter":
                est_units = max(2, people // 4)
            else:
                est_units = max(2, people // 5)

            demand_aggregation[primary_cat]["needed_quantity"] += est_units

            # Find candidate matching resources
            candidate_resources: List[Resource] = []
            for cat in target_categories:
                candidate_resources.extend(resources_by_category.get(cat, []))

            for res in candidate_resources:
                if res.available_quantity <= 0:
                    continue

                # Haversine distance
                dist_m = haversine_distance_meters(
                    inc.latitude, inc.longitude,
                    res.latitude, res.longitude
                )
                dist_km = round(dist_m / 1000.0, 1)

                # Distance bonus (closer depot gets faster response advantage)
                if dist_km <= 10.0:
                    dist_bonus = 15.0
                elif dist_km <= 25.0:
                    dist_bonus = 10.0
                elif dist_km <= 50.0:
                    dist_bonus = 5.0
                else:
                    dist_bonus = 0.0

                # Casualty and Vulnerability scale
                casualty_factor = min(25.0, people * 0.7)
                vuln_factor = 10.0 if has_vulnerable else 0.0

                # Scarcity urgency factor
                is_scarcity = res.available_quantity <= res.low_stock_threshold
                scarcity_bonus = 15.0 if is_scarcity else 0.0

                # Composite AI Urgency Score (0 - 100)
                urgency_score = min(
                    100.0,
                    round(
                        (base_priority * 0.40) * need_mult * (crisis_weight / 1.1)
                        + casualty_factor
                        + vuln_factor
                        + dist_bonus
                        + scarcity_bonus,
                        1
                    )
                )

                if urgency_score >= 80.0:
                    urgency_label = "CRITICAL"
                    demand_aggregation[primary_cat]["critical_count"] += 1
                elif urgency_score >= 65.0:
                    urgency_label = "HIGH"
                elif urgency_score >= 45.0:
                    urgency_label = "MEDIUM"
                else:
                    urgency_label = "LOW"

                # Suggested dispatch quantity
                suggested_qty = max(1, min(int(res.available_quantity), est_units))

                # Build AI Rationale
                rationale_clauses = []
                if people >= 20:
                    rationale_clauses.append(f"High-density casualty exposure ({people} individuals affected)")
                elif people > 0:
                    rationale_clauses.append(f"{people} individuals impacted by {inc.crisis_type}")

                if dist_km < 12.0:
                    rationale_clauses.append(f"Rapid local dispatch window ({dist_km} km away)")
                else:
                    rationale_clauses.append(f"{dist_km} km transit from {res.location_text or 'depot'}")

                if is_scarcity:
                    rationale_clauses.append(f"Depot stock in deficit status ({res.available_quantity} {res.unit} left)")

                if has_vulnerable:
                    rationale_clauses.append(f"Vulnerable groups present ({', '.join(inc.vulnerable_groups)})")

                prioritized_allocations.append({
                    "incident_id": str(inc.id),
                    "public_id": inc.public_id,
                    "incident_title": inc.title,
                    "crisis_type": inc.crisis_type,
                    "incident_location": inc.location_text,
                    "people_affected": people,
                    "incident_priority": base_priority,
                    "immediate_need": need,
                    "resource_id": str(res.id),
                    "resource_name": res.name,
                    "resource_type": res.resource_type,
                    "resource_unit": res.unit,
                    "depot_location": res.location_text,
                    "provider_org": res.provider_org,
                    "distance_km": dist_km,
                    "available_quantity": res.available_quantity,
                    "suggested_dispatch_quantity": suggested_qty,
                    "urgency_score": urgency_score,
                    "urgency_label": urgency_label,
                    "is_low_stock": is_scarcity,
                    "ai_rationale": " • ".join(rationale_clauses),
                })

    # Sort allocations by urgency score descending
    prioritized_allocations.sort(key=lambda x: x["urgency_score"], reverse=True)

    # Format Demand vs Available Stock summary
    summary_list = []
    for cat, data in demand_aggregation.items():
        cat_resources = resources_by_category.get(cat, [])
        total_avail = sum(r.available_quantity for r in cat_resources)
        deficit = max(0.0, data["needed_quantity"] - total_avail)
        summary_list.append({
            "resource_type": cat,
            "demanded_quantity": round(data["needed_quantity"], 1),
            "available_quantity": round(total_avail, 1),
            "deficit_quantity": round(deficit, 1),
            "incident_count": data["incident_count"],
            "critical_incident_count": data["critical_count"],
            "has_deficit": deficit > 0,
        })

    summary_list.sort(key=lambda s: (s["critical_incident_count"], s["deficit_quantity"]), reverse=True)

    critical_count = sum(1 for a in prioritized_allocations if a["urgency_label"] == "CRITICAL")

    return {
        "prioritized_allocations": prioritized_allocations[:25],
        "demand_summary": summary_list,
        "total_active_incidents": len(incidents),
        "critical_allocations_count": critical_count,
    }


async def allocate_resource_units(
    db: AsyncSession,
    resource_id: uuid.UUID,
    incident_id: uuid.UUID,
    quantity: float,
    actor_id: uuid.UUID,
    notes: Optional[str] = None
) -> Resource:
    """Execute resource allocation from inventory pool to an active incident,
    decrementing available stock, updating allocation state, and logging audit + notification.
    """
    res_stmt = select(Resource).where(Resource.id == resource_id, Resource.is_active == True)
    res_exec = await db.execute(res_stmt)
    resource = res_exec.scalar_one_or_none()
    if not resource:
        raise ValueError("Resource not found or inactive.")

    if quantity <= 0:
        raise ValueError("Allocation quantity must be greater than zero.")

    if quantity > resource.available_quantity:
        raise ValueError(
            f"Requested quantity ({quantity} {resource.unit}) exceeds available stock ({resource.available_quantity} {resource.unit})."
        )

    inc_stmt = select(Incident).where(Incident.id == incident_id)
    inc_exec = await db.execute(inc_stmt)
    incident = inc_exec.scalar_one_or_none()
    if not incident:
        raise ValueError("Target incident not found.")

    # Update resource allocations
    resource.allocated_quantity = (resource.allocated_quantity or 0.0) + quantity
    if resource.available_quantity <= 0:
        resource.availability = "out_of_stock"
    elif resource.available_quantity <= resource.low_stock_threshold:
        resource.availability = "low_stock"

    # Audit log
    await log_audit_event(
        db=db,
        action="resource_allocated_to_incident",
        entity_type="resource",
        entity_id=resource.id,
        actor_id=actor_id,
        after={
            "incident_id": str(incident.id),
            "incident_public_id": incident.public_id,
            "allocated_units": quantity,
            "remaining_available": resource.available_quantity,
            "unit": resource.unit,
            "notes": notes,
        }
    )

    # Dispatch notification to incident reporter (if citizen) & coordinator channels
    if incident.reporter_id:
        await dispatch_notification(
            db=db,
            user_id=incident.reporter_id,
            type="resource_dispatch",
            title=f"Supplies Dispatched: {quantity} {resource.unit} of {resource.name}",
            body=f"Emergency supplies ({quantity} {resource.unit} of {resource.name}) have been dispatched from {resource.location_text or 'depot'} to {incident.location_text}.",
            link=f"/citizen/track?id={incident.public_id}"
        )

    await db.commit()
    await db.refresh(resource)
    return resource
