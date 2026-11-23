import uuid
from typing import List, Dict, Any, Optional
from sqlalchemy import select, and_
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.incident import Incident
from app.models.volunteer import VolunteerProfile
from app.models.user import User, ApprovalStatusEnum
from app.models.resource import Resource
from app.models.task import Task, TaskStatusEnum
from app.services.duplicates import haversine_distance_meters

# Skill relevance dictionary mapping crisis types and needs to volunteer skills
SKILL_WEIGHTS = {
    "flood": ["swiftwater rescue", "boat operation", "swimming", "first aid", "evacuation"],
    "landslide": ["search & rescue", "heavy lifting", "first aid", "debris clearance", "rope rescue"],
    "earthquake": ["urban search and rescue", "triage", "structural assessment", "first aid", "shelter setup"],
    "fire": ["fire suppression", "evacuation", "burn treatment", "first aid"],
    "medical": ["first aid", "nursing", "paramedic", "cpr", "trauma triage"],
    "other": ["logistics", "distribution", "community coordination", "driving"]
}

NEED_TO_RESOURCE_MAP = {
    "rescue": ["vehicle", "equipment", "personnel"],
    "boat": ["vehicle", "equipment"],
    "clean water": ["water"],
    "water": ["water"],
    "food": ["food"],
    "medical": ["medicine", "equipment"],
    "medicine": ["medicine"],
    "shelter": ["shelter"]
}


async def recommend_volunteers_and_resources(
    db: AsyncSession,
    incident_id: uuid.UUID
) -> Dict[str, Any]:
    """Rule-based, explainable recommendation engine for volunteer and resource dispatch.
    
    Ranks approved volunteers based on:
      1. Spatial proximity (Haversine distance from current GPS coordinates)
      2. Skill set alignment with incident crisis type and immediate needs
      3. Vehicle readiness
      4. Current workload (fewer active missions = higher availability)
    
    Identifies available staging pool resources matching immediate needs.
    """
    # 1. Fetch incident
    inc_stmt = select(Incident).where(Incident.id == incident_id)
    inc_res = await db.execute(inc_stmt)
    incident = inc_res.scalar_one_or_none()
    if not incident:
        raise ValueError(f"Incident {incident_id} not found.")

    # 2. Fetch approved, available volunteers
    vol_stmt = (
        select(VolunteerProfile)
        .join(User, VolunteerProfile.user_id == User.id)
        .options(selectinload(VolunteerProfile.user))
        .where(
            User.approval_status == ApprovalStatusEnum.APPROVED,
            VolunteerProfile.is_available == True
        )
    )
    vol_res = await db.execute(vol_stmt)
    volunteers = vol_res.scalars().all()

    # 3. Fetch current active tasks to evaluate workload
    task_stmt = select(Task).where(
        Task.status.in_([
            TaskStatusEnum.ASSIGNED.value,
            TaskStatusEnum.ACCEPTED.value,
            TaskStatusEnum.ON_THE_WAY.value,
            TaskStatusEnum.IN_PROGRESS.value
        ])
    )
    task_res = await db.execute(task_stmt)
    active_tasks = task_res.scalars().all()
    workload_map: Dict[uuid.UUID, int] = {}
    for t in active_tasks:
        if t.assigned_to:
            workload_map[t.assigned_to] = workload_map.get(t.assigned_to, 0) + 1

    # 4. Rank Volunteers
    relevant_skills = list(SKILL_WEIGHTS.get(incident.crisis_type.lower(), SKILL_WEIGHTS["other"]))
    for need in incident.immediate_needs:
        if need.lower() in SKILL_WEIGHTS:
            relevant_skills.extend(SKILL_WEIGHTS[need.lower()])

    scored_volunteers = []
    for vol in volunteers:
        # Distance calculation
        dist_m = haversine_distance_meters(
            incident.latitude, incident.longitude,
            vol.latitude, vol.longitude
        )
        dist_km = dist_m / 1000.0

        # Distance score (40 pts max - 0km -> 40, 20km -> 0)
        dist_score = max(0.0, 40.0 * (1.0 - (dist_km / 25.0)))

        # Skill match score (35 pts max)
        vol_skills = [s.lower() for s in (vol.skills or [])]
        matched_skills = [s for s in relevant_skills if any(s in vs for vs in vol_skills)]
        skill_score = min(35.0, len(matched_skills) * 12.0)

        # Vehicle score (15 pts max)
        vehicle_score = 0.0
        if vol.vehicle_type and vol.vehicle_type != "none":
            vehicle_score = 15.0 if ("boat" in (vol.vehicle_type or "").lower() or "4x4" in (vol.vehicle_type or "").lower()) else 10.0

        # Workload penalty (10 pts max)
        active_count = workload_map.get(vol.user_id, 0)
        workload_score = max(0.0, 10.0 - (active_count * 5.0))

        total_match = round(dist_score + skill_score + vehicle_score + workload_score, 1)

        rationale_parts = []
        if dist_km < 5.0:
            rationale_parts.append(f"Highly localized ({dist_km:.1f} km away)")
        else:
            rationale_parts.append(f"{dist_km:.1f} km distance")

        if matched_skills:
            rationale_parts.append(f"Matching skills: {', '.join(matched_skills[:2])}")
        if vol.vehicle_type and vol.vehicle_type != "none":
            rationale_parts.append(f"Vehicle: {vol.vehicle_type}")
        if active_count == 0:
            rationale_parts.append("Fully standby (0 active missions)")

        scored_volunteers.append({
            "volunteer_id": str(vol.user_id),
            "name": vol.user.full_name if vol.user else "Volunteer",
            "phone": vol.user.phone if vol.user else None,
            "district": "Sunsari",
            "distance_km": round(dist_km, 1),
            "vehicle_type": vol.vehicle_type,
            "skills": vol.skills,
            "active_tasks": active_count,
            "match_score": total_match,
            "recommendation_rationale": " • ".join(rationale_parts)
        })

    scored_volunteers.sort(key=lambda v: v["match_score"], reverse=True)

    # 5. Resource Recommendations
    res_stmt = select(Resource).where(Resource.is_active == True)
    res_exec = await db.execute(res_stmt)
    all_resources = res_exec.scalars().all()

    recommended_resources = []
    for need in incident.immediate_needs:
        target_categories = NEED_TO_RESOURCE_MAP.get(need.lower(), ["equipment", "food", "water"])
        for r in all_resources:
            if r.resource_type.lower() in target_categories and r.available_quantity > 0:
                # Suggest quantity based on people affected
                suggested_qty = max(1, min(int(r.available_quantity), (incident.people_affected or 5)))
                recommended_resources.append({
                    "resource_id": str(r.id),
                    "name": r.name,
                    "category": r.resource_type,
                    "unit": r.unit,
                    "available_quantity": r.available_quantity,
                    "suggested_dispatch_quantity": suggested_qty,
                    "location_name": r.location_text,
                    "provider_org": r.provider_org,
                    "reason": f"Fulfills immediate need '{need}' at incident locus."
                })

    return {
        "incident_id": str(incident.id),
        "public_id": incident.public_id,
        "crisis_type": incident.crisis_type,
        "location_text": incident.location_text,
        "recommended_volunteers": scored_volunteers[:5],
        "recommended_resources": recommended_resources[:6]
    }
