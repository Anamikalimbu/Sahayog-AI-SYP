import uuid
import logging
from datetime import datetime, timezone, timedelta
from typing import List, Dict, Any, Optional
from sqlalchemy import select, or_, and_, func
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.task import Task, TaskStatusEnum
from app.models.incident import Incident
from app.models.volunteer import VolunteerProfile
from app.models.user import User, ApprovalStatusEnum, RoleEnum
from app.models.resource import Resource
from app.services.duplicates import haversine_distance_meters
from app.services.matching import recommend_volunteers_and_resources, SKILL_WEIGHTS
from app.services.audit import log_audit_event
from app.services.notifications.dispatcher import dispatch_notification

logger = logging.getLogger(__name__)

# Crisis SOP guidelines for volunteers
CRISIS_SOP_GUIDELINES = {
    "flood": {
        "precautions": [
            "Never enter fast-flowing swiftwater without a tethered safety line and flotation device.",
            "Watch out for submerged electrical power lines, open storm drains, and structural washouts.",
            "Decontaminate boots and equipment after contact with floodwaters to prevent waterborne contagion.",
            "Prioritize children, elderly, and immobile persons for initial inflatable boat transfer."
        ],
        "gear_checklist": [
            "Personal Flotation Device (PFD / Type V Life Jacket)",
            "Waterproof high-lumen tactical headlamp with extra batteries",
            "Heavy-duty rescue throw bag (minimum 20 meters)",
            "Neoprene gloves and puncture-resistant wading boots",
            "Emergency trauma first aid kit with water-resistant wrap",
            "VHF 2-way handheld transceiver or satellite communicator"
        ],
        "sop_steps": [
            "1. Establish visual and radio contact with the local incident staging commander on site.",
            "2. Assess water flow velocity, depth, and stable ingress/egress points before deploying.",
            "3. Issue life jackets to stranded citizens immediately upon physical contact.",
            "4. Transfer evacuees in small stable groups to the elevated dry-zone triage staging center.",
            "5. Log headcounts and transmit confirmation to Crisis Command via the Sahayog mobile portal."
        ]
    },
    "landslide": {
        "precautions": [
            "Continuously observe uphill slopes for signs of secondary rockfall, mud slips, or cracking soil.",
            "Do not cut or destabilize toe of slope debris during manual extraction without spotter confirmation.",
            "Wear a certified climbing/construction helmet and eye protection at all times in the slide zone.",
            "Maintain an active escape route clear of mud chutes and heavy machinery operating paths."
        ],
        "gear_checklist": [
            "ANSI-certified safety helmet and eye protection goggles",
            "High-traction steel-toe tactical boots and heavy leather extrication gloves",
            "Collapsible avalanche/debris probe and trenching entrenchment tool",
            "Heavy-duty high-tensile rescue webbing and carabiners",
            "Cervical collar and lightweight rigid folding stretcher (Sked/MegaMover)",
            "High-visibility reflective safety harness with signaling whistle"
        ],
        "sop_steps": [
            "1. Position a designated slope-watcher at an elevated vantage point with an audible alert horn.",
            "2. Conduct acoustic search and visual sweeps of trapped dwellings along the peripheral edge.",
            "3. Clear loose surface boulders and debris manually before attempting trapped victim extrication.",
            "4. Stabilize head, neck, and fractures before moving casualties onto transport stretchers.",
            "5. Transfer to mobile ambulance rendezvous point and update Sahayog mission progress notes."
        ]
    },
    "earthquake": {
        "precautions": [
            "Anticipate violent structural aftershocks; avoid lingering under unreinforced masonry parapets.",
            "Shut off main gas valves and severed electrical conduits prior to entering partially damaged rooms.",
            "Treat all dust clouds as respiratory hazards; don N95 or P100 respirators immediately.",
            "Do not enter confined void spaces without a secondary back-up rescuer stationed at the breach."
        ],
        "gear_checklist": [
            "Heavy-duty dust respirator (N95 or P100 grade)",
            "Heavy-duty impact gloves and steel-shank boots",
            "Portable acoustic search microphone or visual endoscope probe",
            "Emergency structural cribbing wedges and mechanical jack (hydraulic/screw)",
            "Burn dressing kits, tourniquets, and IV fluid stabilization packs",
            "Megaphone and high-frequency signaling beacon"
        ],
        "sop_steps": [
            "1. Perform 360-degree perimeter structural hazard triage (Mark structure as Safe / Caution / Unsafe).",
            "2. Call out in local dialect and listen during periodic 30-second silent periods.",
            "3. Breach only stable void spaces and shore collapsing structural lintels with timber cribbing.",
            "4. Apply rapid triage tags (Immediate Red, Delayed Yellow, Minor Green) to all located persons.",
            "5. Direct ambulatory survivors to community stadium shelters and coordinate emergency medical evac."
        ]
    },
    "fire": {
        "precautions": [
            "Never enter smoke-filled structures without thermal protective gear and positive pressure SCBA.",
            "Beware of backdraft and flashover conditions; feel doors for intense heat before opening.",
            "Stay low beneath the toxic superheated smoke layer when moving casualties to safety.",
            "Establish an immediate supply perimeter around fire hydrant or municipal water tankers."
        ],
        "gear_checklist": [
            "Flame-resistant turnout coat and flash-hood",
            "Thermal imaging camera (if available) or IR non-contact thermometer",
            "Dry chemical ABC fire extinguishers and CO2 suppression units",
            "Sterile burn dressings and saline rinse solution packs",
            "Smoke evacuation hood for civilian victim rescue",
            "Thermal insulated rescue gloves and fire-retardant safety line"
        ],
        "sop_steps": [
            "1. Verify that electrical mains and gas supplies to the burning structure are isolated.",
            "2. Assist local fire brigade with crowd control and establishing an unobstructed hose line perimeter.",
            "3. Remove combustible containers and gas cylinders from neighboring exposed buildings.",
            "4. Provide cool saline soaks and sterile burn dressings to casualties pending medical triage.",
            "5. Log casualty counts and mission evidence on Sahayog AI Task Portal."
        ]
    },
    "medical": {
        "precautions": [
            "Enforce universal bloodborne pathogen precautions: disposable nitrile gloves, mask, eye shield.",
            "Evaluate scene safety for lingering hazards (traffic, toxic runoff, collapsed power) before treating.",
            "Do not move casualties with suspected spinal trauma unless immediate life threats exist."
        ],
        "gear_checklist": [
            "Nitrile examination gloves and medical face masks",
            "Combat Application Tourniquets (CAT) and pressure hemostatic bandages",
            "Automated External Defibrillator (AED) and manual resuscitator bag-valve-mask",
            "Digital pulse oximeter, blood pressure cuff, and glucometer",
            "Hypothermia emergency space blankets and oral rehydration salts",
            "Medical triage ribbons (Red/Yellow/Green/Black)"
        ],
        "sop_steps": [
            "1. Conduct START rapid triage: Assess respirations, radial pulse perfusion, and mental status.",
            "2. Control severe arterial hemorrhage immediately using arterial tourniquets or hemostatic gauze.",
            "3. Clear and maintain patent airway, placing unconscious breathing victims in recovery position.",
            "4. Administer clean drinking water and ORS electrolytes to dehydrated or heat-exhausted citizens.",
            "5. Coordinate patient priority transfer with dispatched ambulances and update task log."
        ]
    },
    "other": {
        "precautions": [
            "Maintain situational awareness of local community dynamics, transport routes, and weather shifts.",
            "Avoid lone deployments; operate in minimum teams of two with check-in schedules."
        ],
        "gear_checklist": [
            "High-visibility safety vest and protective work gloves",
            "Smartphone or rugged tablet with offline Sahayog AI app and GPS navigation",
            "Standard multi-tool, heavy-duty duct tape, and waterproof tarp",
            "Basic first aid kit and personal water canteen"
        ],
        "sop_steps": [
            "1. Report to the district crisis coordinator or local municipal representative upon arrival.",
            "2. Verify recipient identity and record distribution logs for all relief supplies disbursed.",
            "3. Report unexpected obstacles or emerging bottlenecks back to Crisis Command immediately.",
            "4. Take photo evidence of completed task and upload via Sahayog Task portal."
        ]
    }
}


async def compute_task_prioritization(db: AsyncSession) -> Dict[str, Any]:
    """Evaluates all open/active tasks, computing dynamic AI urgency scores,
    identifying stalled dispatches, and providing explainable priority recommendations.
    """
    # 1. Fetch active tasks
    active_statuses = [
        TaskStatusEnum.ASSIGNED.value,
        TaskStatusEnum.ACCEPTED.value,
        TaskStatusEnum.ON_THE_WAY.value,
        TaskStatusEnum.IN_PROGRESS.value,
        TaskStatusEnum.REJECTED.value,
    ]

    stmt = (
        select(Task)
        .options(
            selectinload(Task.incident),
            selectinload(Task.assignee),
            selectinload(Task.assigner),
            selectinload(Task.resource),
        )
        .where(Task.status.in_(active_statuses))
        .order_by(Task.created_at.desc())
    )
    result = await db.execute(stmt)
    tasks = result.scalars().all()

    now_utc = datetime.now(timezone.utc)
    prioritized_tasks = []
    stalled_count = 0
    critical_count = 0

    for t in tasks:
        inc = t.incident
        inc_priority = inc.priority_score if inc and inc.priority_score is not None else 50.0
        people = inc.people_affected if inc and inc.people_affected is not None else 5
        crisis_type = (inc.crisis_type if inc else "other").lower()
        has_vulnerable = len(inc.vulnerable_groups if inc else []) > 0

        # Calculate time elapsed since creation / assignment
        created_time = t.created_at if t.created_at.tzinfo else t.created_at.replace(tzinfo=timezone.utc)
        elapsed_hours = max(0.1, (now_utc - created_time).total_seconds() / 3600.0)

        # Baseline priority contribution (40 pts)
        base_score = inc_priority * 0.40

        # Status & Stagnation urgency contribution (25 pts)
        stagnation_points = 0.0
        is_stalled = False
        action_recommendation = "Maintain regular mission monitoring"

        if t.status == TaskStatusEnum.REJECTED.value:
            stagnation_points = 25.0
            is_stalled = True
            action_recommendation = "Reassign task immediately: volunteer rejected mission."
        elif t.status == TaskStatusEnum.ASSIGNED.value:
            if elapsed_hours >= 2.0:
                stagnation_points = 20.0
                is_stalled = True
                action_recommendation = f"Stalled dispatch: assigned {elapsed_hours:.1f}h ago with no volunteer acceptance. Reassign recommended."
            elif elapsed_hours >= 1.0:
                stagnation_points = 12.0
                action_recommendation = "Awaiting volunteer acceptance; follow up via direct phone hotline."
            else:
                stagnation_points = 5.0
        elif t.status == TaskStatusEnum.ACCEPTED.value:
            if elapsed_hours >= 3.0:
                stagnation_points = 15.0
                action_recommendation = "Accepted task has not progressed to on_the_way; verify volunteer transit."
            else:
                stagnation_points = 6.0
        elif t.status == TaskStatusEnum.IN_PROGRESS.value:
            stagnation_points = 10.0
            action_recommendation = "Mission in progress on site; monitor for resolution confirmation."

        if is_stalled:
            stalled_count += 1

        # Casualty exposure factor (20 pts)
        casualty_score = min(20.0, (people or 5) * 0.6)

        # Vulnerable population factor (10 pts)
        vuln_score = 10.0 if has_vulnerable else 0.0

        # Time urgency multiplier (Sitting idle increases priority)
        time_penalty = min(15.0, elapsed_hours * 2.5)

        # Composite AI Urgency Score
        raw_score = base_score + stagnation_points + casualty_score + vuln_score + time_penalty
        ai_urgency_score = min(100.0, round(raw_score, 1))

        if ai_urgency_score >= 80.0:
            urgency_tier = "CRITICAL"
            critical_count += 1
        elif ai_urgency_score >= 65.0:
            urgency_tier = "HIGH"
        elif ai_urgency_score >= 45.0:
            urgency_tier = "MEDIUM"
        else:
            urgency_tier = "LOW"

        # Explainable Rationale
        rationale_parts = []
        if is_stalled:
            rationale_parts.append(f"STALLED: {t.status.upper()} for {elapsed_hours:.1f} hours")
        if people >= 20:
            rationale_parts.append(f"High casualty scale ({people} people at risk)")
        elif people > 0:
            rationale_parts.append(f"{people} people affected ({crisis_type})")

        if has_vulnerable:
            rationale_parts.append(f"Vulnerable groups at locus ({', '.join(inc.vulnerable_groups)})")

        if t.resource:
            rationale_parts.append(f"Resource allocated: {t.allocated_quantity or ''} {t.resource.unit} of {t.resource.name}")

        prioritized_tasks.append({
            "task_id": str(t.id),
            "title": t.title,
            "description": t.description,
            "status": t.status,
            "priority": t.priority,
            "ai_urgency_score": ai_urgency_score,
            "urgency_tier": urgency_tier,
            "is_stalled": is_stalled,
            "elapsed_hours": round(elapsed_hours, 1),
            "incident_id": str(inc.id) if inc else None,
            "incident_public_id": inc.public_id if inc else "N/A",
            "incident_title": inc.title if inc else "N/A",
            "crisis_type": crisis_type,
            "incident_location": inc.location_text if inc else "N/A",
            "people_affected": people,
            "assignee_id": str(t.assigned_to),
            "assignee_name": t.assignee.full_name if t.assignee else "Volunteer",
            "assignee_phone": t.assignee.phone if t.assignee else None,
            "resource_name": t.resource.name if t.resource else None,
            "allocated_quantity": t.allocated_quantity,
            "ai_rationale": " • ".join(rationale_parts) if rationale_parts else "Standard scheduled mission",
            "action_recommendation": action_recommendation,
        })

    # Sort tasks by AI urgency score descending
    prioritized_tasks.sort(key=lambda x: x["ai_urgency_score"], reverse=True)
    stalled_tasks = [t for t in prioritized_tasks if t.get("is_stalled")]

    return {
        "prioritized_tasks": prioritized_tasks,
        "stalled_tasks": stalled_tasks,
        "total_active_tasks": len(tasks),
        "stalled_tasks_count": stalled_count,
        "critical_tasks_count": critical_count,
        "metrics": {
            "total_active_tasks": len(tasks),
            "stalled_count": stalled_count,
            "critical_urgency_count": critical_count,
        },
    }


async def generate_ai_tasks_for_incident(
    db: AsyncSession,
    incident_id: uuid.UUID
) -> Dict[str, Any]:
    """Decomposes an active incident into structured, high-priority mission tasks
    with suggested volunteers, required skills, and resources.
    """
    inc_stmt = select(Incident).where(Incident.id == incident_id)
    inc_res = await db.execute(inc_stmt)
    incident = inc_res.scalar_one_or_none()
    if not incident:
        raise ValueError(f"Incident {incident_id} not found.")

    # Get volunteer recommendation rankings
    match_data = await recommend_volunteers_and_resources(db, incident_id)
    top_volunteers = match_data.get("recommended_volunteers", [])
    top_resources = match_data.get("recommended_resources", [])

    crisis_type = (incident.crisis_type or "other").lower()
    needs = incident.immediate_needs or ["rescue", "water"]
    people = incident.people_affected or 5
    locus = incident.location_text or "Disaster Zone"

    suggested_tasks = []

    # Task 1: Primary Life-Safety Rescue / Evacuation
    best_vol_1 = top_volunteers[0] if len(top_volunteers) > 0 else None
    if crisis_type in ["flood", "landslide", "earthquake", "fire"]:
        suggested_tasks.append({
            "task_key": "evacuation_and_rescue",
            "title": f"Rapid Search & Evacuation at {locus}",
            "description": f"Deploy immediate life-safety extraction team for {people} individuals affected by {crisis_type}. Verify stable evacuation egress and transport ambulatory victims to community shelter.",
            "priority": "urgent" if incident.priority_score >= 70 else "high",
            "required_skills": SKILL_WEIGHTS.get(crisis_type, ["search & rescue", "first aid"])[:3],
            "recommended_volunteer": best_vol_1,
            "recommended_resource": top_resources[0] if len(top_resources) > 0 else None,
            "estimated_duration_hours": 3,
        })

    # Task 2: Medical First Aid / Triage Station
    if "medical" in needs or "medicine" in needs or people >= 15 or crisis_type == "medical":
        best_vol_2 = top_volunteers[1] if len(top_volunteers) > 1 else best_vol_1
        med_resource = next((r for r in top_resources if r.get("category") == "medicine"), None)
        suggested_tasks.append({
            "task_key": "medical_triage",
            "title": f"Emergency First Aid & Trauma Triage Post",
            "description": f"Establish mobile paramedic first aid staging. Stabilize wounded, distribute oral rehydration, and prioritize critical hospital transport for {people} impacted individuals.",
            "priority": "urgent",
            "required_skills": ["first aid", "trauma triage", "nursing"],
            "recommended_volunteer": best_vol_2,
            "recommended_resource": med_resource,
            "estimated_duration_hours": 2,
        })

    # Task 3: Essential Supply Distribution (Water, Food, Shelter)
    supply_needs = [n for n in needs if n in ["water", "clean water", "food", "shelter", "equipment"]]
    if supply_needs or not suggested_tasks:
        best_vol_3 = top_volunteers[2] if len(top_volunteers) > 2 else (top_volunteers[0] if top_volunteers else None)
        supply_res = next((r for r in top_resources if r.get("category") in ["water", "food", "shelter"]), None)
        suggested_tasks.append({
            "task_key": "supply_distribution",
            "title": f"Critical Supply Distribution ({', '.join(supply_needs) if supply_needs else 'Water & Rations'})",
            "description": f"Transport and distribute emergency relief supplies to displaced families at {locus}. Ensure equitable distribution and verify recipient count.",
            "priority": "high",
            "required_skills": ["logistics", "distribution", "community coordination"],
            "recommended_volunteer": best_vol_3,
            "recommended_resource": supply_res,
            "estimated_duration_hours": 4,
        })

    return {
        "incident_id": str(incident.id),
        "incident_public_id": incident.public_id,
        "incident_title": incident.title,
        "crisis_type": incident.crisis_type,
        "location_text": incident.location_text,
        "priority_score": incident.priority_score,
        "suggested_tasks": suggested_tasks,
        "tasks": suggested_tasks,
    }


async def get_task_ai_guidance(db: AsyncSession, task_id: uuid.UUID) -> Dict[str, Any]:
    """Generates situational safety precautions, gear checklists, and step-by-step
    standard operating procedures (SOP) tailored to the task's crisis type.
    """
    stmt = (
        select(Task)
        .options(
            selectinload(Task.incident),
            selectinload(Task.assignee),
            selectinload(Task.resource),
        )
        .where(Task.id == task_id)
    )
    res = await db.execute(stmt)
    task = res.scalar_one_or_none()
    if not task:
        raise ValueError(f"Task {task_id} not found.")

    inc = task.incident
    crisis_type = (inc.crisis_type if inc else "other").lower()
    sop_data = CRISIS_SOP_GUIDELINES.get(crisis_type, CRISIS_SOP_GUIDELINES["other"])

    return {
        "task_id": str(task.id),
        "title": task.title,
        "crisis_type": crisis_type,
        "incident_location": inc.location_text if inc else "Field Locus",
        "people_affected": inc.people_affected if inc else 5,
        "vulnerable_groups": inc.vulnerable_groups if inc else [],
        "priority": task.priority,
        "status": task.status,
        "precautions": sop_data["precautions"],
        "gear_checklist": sop_data["gear_checklist"],
        "sop_steps": sop_data["sop_steps"],
    }


async def reassign_stalled_task(
    db: AsyncSession,
    task_id: uuid.UUID,
    actor_id: uuid.UUID
) -> Task:
    """Finds the next optimal standby volunteer using proximity & skill matching
    and automatically reassigns a stalled or rejected mission.
    """
    stmt = (
        select(Task)
        .options(
            selectinload(Task.incident),
            selectinload(Task.assignee),
        )
        .where(Task.id == task_id)
    )
    res = await db.execute(stmt)
    task = res.scalar_one_or_none()
    if not task:
        raise ValueError("Task not found.")

    inc = task.incident
    if not inc:
        raise ValueError("Cannot reassign task without linked incident.")

    # Match volunteers
    match_data = await recommend_volunteers_and_resources(db, inc.id)
    recommended = match_data.get("recommended_volunteers", [])

    # Filter out current assignee
    candidates = [v for v in recommended if uuid.UUID(v["volunteer_id"]) != task.assigned_to]
    if not candidates:
        raise ValueError("No alternative standby volunteers currently available in regional perimeter.")

    best_candidate = candidates[0]
    new_assignee_id = uuid.UUID(best_candidate["volunteer_id"])

    prev_assignee_name = task.assignee.full_name if task.assignee else "Previous Volunteer"
    task.assigned_to = new_assignee_id
    task.assigned_by = actor_id
    task.status = TaskStatusEnum.ASSIGNED.value
    task.reject_reason = None
    task.progress_notes = f"AI Reassignment: transferred from {prev_assignee_name} due to dispatch urgency."

    # Audit log
    await log_audit_event(
        db=db,
        action="task_ai_reassigned",
        entity_type="task",
        entity_id=task.id,
        actor_id=actor_id,
        after={
            "new_assigned_to": str(new_assignee_id),
            "match_score": best_candidate["match_score"],
            "distance_km": best_candidate["distance_km"],
            "rationale": best_candidate.get("recommendation_rationale"),
        }
    )

    # Dispatch notification to new volunteer
    await dispatch_notification(
        db=db,
        user_id=new_assignee_id,
        type="task_assigned",
        title=f"Emergency Mission Reassigned: {task.title}",
        body=f"High-priority mission in {inc.location_text} reassigned to your unit. Distance: {best_candidate['distance_km']} km.",
        link="/volunteer"
    )

    await db.commit()
    await db.refresh(task)
    return task
