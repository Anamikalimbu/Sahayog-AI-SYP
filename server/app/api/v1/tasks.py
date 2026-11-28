import uuid
from datetime import datetime, timezone
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func, or_
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_db, get_current_user
from app.core.rbac import require_coordinator_or_admin, require_volunteer
from app.models.user import User, RoleEnum, ApprovalStatusEnum
from app.models.incident import Incident
from app.models.resource import Resource
from app.models.task import Task, TaskEvidence, TaskStatusEnum, VALID_TASK_TRANSITIONS
from app.services.audit import log_audit_event
from app.schemas.task import (
    TaskCreate,
    TaskRejectIn,
    TaskProgressIn,
    TaskCompleteIn,
    TaskEvidenceCreate,
    TaskEvidenceOut,
    TaskOut,
)
from app.schemas.user import UserOut
from app.schemas.resource import ResourceOut
from app.services.notifications.dispatcher import dispatch_notification
from app.services.task_ai import (
    compute_task_prioritization,
    generate_ai_tasks_for_incident,
    get_task_ai_guidance,
    reassign_stalled_task,
)

router = APIRouter(prefix="/tasks", tags=["Tasks"])


def _build_task_out(task: Task) -> TaskOut:
    """Helper to convert Task model with loaded relationships to TaskOut schema."""
    assignee_out = UserOut.model_validate(task.assignee) if task.assignee else None
    assigner_out = UserOut.model_validate(task.assigner) if task.assigner else None
    resource_out = None
    if task.resource:
        resource_out = ResourceOut(
            id=task.resource.id,
            name=task.resource.name,
            resource_type=task.resource.resource_type,
            quantity=task.resource.quantity,
            unit=task.resource.unit,
            allocated_quantity=task.resource.allocated_quantity,
            available_quantity=task.resource.available_quantity,
            latitude=task.resource.latitude,
            longitude=task.resource.longitude,
            location_text=task.resource.location_text,
            contact_info=task.resource.contact_info,
            availability=task.resource.availability,
            low_stock_threshold=task.resource.low_stock_threshold,
            provider_org=task.resource.provider_org,
            department_id=task.resource.department_id,
            image_path=task.resource.image_path,
            is_low_stock=task.resource.is_low_stock,
            is_active=task.resource.is_active,
            created_at=task.resource.created_at,
            updated_at=task.resource.updated_at,
        )

    evidence_out = [
        TaskEvidenceOut(
            id=e.id,
            task_id=e.task_id,
            file_path=e.file_path,
            mime_type=e.mime_type,
            note=e.note,
            uploaded_by=e.uploaded_by,
            created_at=e.created_at,
        )
        for e in (task.evidence or [])
    ]

    return TaskOut(
        id=task.id,
        incident_id=task.incident_id,
        assigned_to=task.assigned_to,
        assigned_by=task.assigned_by,
        resource_id=task.resource_id,
        allocated_quantity=task.allocated_quantity,
        title=task.title,
        description=task.description,
        priority=task.priority,
        status=task.status,
        due_at=task.due_at,
        reject_reason=task.reject_reason,
        progress_notes=task.progress_notes,
        completed_at=task.completed_at,
        confirmed_by=task.confirmed_by,
        confirmed_at=task.confirmed_at,
        created_at=task.created_at,
        updated_at=task.updated_at,
        assignee=assignee_out,
        assigner=assigner_out,
        resource=resource_out,
        evidence=evidence_out,
    )


async def _get_task_with_relations(db: AsyncSession, task_id: uuid.UUID) -> Optional[Task]:
    result = await db.execute(
        select(Task)
        .where(Task.id == task_id)
        .options(
            selectinload(Task.assignee),
            selectinload(Task.assigner),
            selectinload(Task.resource),
            selectinload(Task.evidence),
        )
    )
    return result.scalar_one_or_none()


@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
async def create_task(
    task_in: TaskCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_coordinator_or_admin),
):
    # 1. Validate incident exists
    inc_res = await db.execute(select(Incident).where(Incident.id == task_in.incident_id))
    incident = inc_res.scalar_one_or_none()
    if not incident:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found")

    # 2. Validate volunteer assignee
    vol_res = await db.execute(select(User).where(User.id == task_in.assigned_to))
    assignee = vol_res.scalar_one_or_none()
    if not assignee:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignee user not found")
    if assignee.role != RoleEnum.VOLUNTEER:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Assignee must be a volunteer")
    if assignee.approval_status != ApprovalStatusEnum.APPROVED:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Volunteer is not approved")

    # 3. Handle resource allocation transactionally
    resource = None
    if task_in.resource_id:
        res_res = await db.execute(select(Resource).where(Resource.id == task_in.resource_id))
        resource = res_res.scalar_one_or_none()
        if not resource:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")
        qty = task_in.allocated_quantity or 0.0
        if qty > resource.available_quantity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient resource quantity. Requested: {qty}, Available: {resource.available_quantity}",
            )
        # Transactional allocation deduction
        resource.allocated_quantity += qty

    # 4. Create Task
    task = Task(
        incident_id=task_in.incident_id,
        assigned_to=task_in.assigned_to,
        assigned_by=current_user.id,
        resource_id=task_in.resource_id,
        allocated_quantity=task_in.allocated_quantity,
        title=task_in.title,
        description=task_in.description,
        priority=task_in.priority,
        status=TaskStatusEnum.ASSIGNED.value,
        due_at=task_in.due_at,
    )
    db.add(task)
    await db.flush()

    # 5. Send dispatch notification to Volunteer
    await dispatch_notification(
        db=db,
        user_id=assignee.id,
        type="task_assigned",
        title=f"New Task Assigned: {task.title}",
        body=f"You have been assigned task '{task.title}' for incident {incident.public_id}. Priority: {task.priority.upper()}.",
        link=f"/volunteer",
    )

    # 6. Audit log
    await log_audit_event(
        db=db,
        action="create_task",
        entity_type="task",
        entity_id=task.id,
        actor_id=current_user.id,
        after={
            "incident_id": str(incident.id),
            "assigned_to": str(assignee.id),
            "title": task.title,
            "resource_id": str(resource.id) if resource else None,
            "allocated_quantity": task.allocated_quantity,
        },
    )
    await db.commit()

    task_full = await _get_task_with_relations(db, task.id)
    return _build_task_out(task_full)


@router.get("", response_model=List[TaskOut])
async def list_tasks(
    status_filter: Optional[str] = Query(None, alias="status", description="Filter by status"),
    priority_filter: Optional[str] = Query(None, alias="priority", description="Filter by priority"),
    incident_id: Optional[uuid.UUID] = Query(None, description="Filter by incident"),
    assigned_to: Optional[uuid.UUID] = Query(None, description="Filter by assignee"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = (
        select(Task)
        .options(
            selectinload(Task.assignee),
            selectinload(Task.assigner),
            selectinload(Task.resource),
            selectinload(Task.evidence),
        )
    )

    # Scoping: If current user is a volunteer, restrict to tasks assigned to them
    if current_user.role == RoleEnum.VOLUNTEER:
        query = query.where(Task.assigned_to == current_user.id)
    elif assigned_to:
        query = query.where(Task.assigned_to == assigned_to)

    if incident_id:
        query = query.where(Task.incident_id == incident_id)
    if status_filter:
        query = query.where(Task.status == status_filter)
    if priority_filter:
        query = query.where(Task.priority == priority_filter)

    query = query.order_by(Task.created_at.desc())
    result = await db.execute(query)
    tasks = result.scalars().all()
    return [_build_task_out(t) for t in tasks]


@router.get("/prioritization")
async def get_task_prioritization(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_coordinator_or_admin),
):
    """AI Task Prioritization & Health Advisor: evaluates active tasks, urgency tiers,
    stalled dispatches, casualty exposures, and provides explainable coordinator recommendations.
    """
    return await compute_task_prioritization(db)


@router.get("/ai-suggest")
async def suggest_tasks_for_incident(
    incident_id: uuid.UUID = Query(..., description="Target incident ID to decompose into tasks"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_coordinator_or_admin),
):
    """AI Task Management: Decomposes a crisis incident into structured, high-priority mission
    tasks with recommended volunteer matches, required skills, and optimal resources.
    """
    try:
        return await generate_ai_tasks_for_incident(db, incident_id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.get("/{id}/ai-guidance")
async def get_task_guidance(
    id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Situational AI Mission Guidance & Safety Protocols: provides field precautions,
    required equipment checklists, and step-by-step SOP for assigned field volunteers.
    """
    try:
        return await get_task_ai_guidance(db, id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.post("/{id}/ai-reassign", response_model=TaskOut)
async def auto_reassign_task(
    id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_coordinator_or_admin),
):
    """AI Task Management: Automatically reassigns a stalled or rejected task to the next
    most optimal standby volunteer based on proximity and skill set matching.
    """
    try:
        updated_task = await reassign_stalled_task(db, id, current_user.id)
        task_full = await _get_task_with_relations(db, updated_task.id)
        return _build_task_out(task_full)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/{id}", response_model=TaskOut)
async def get_task(
    id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = await _get_task_with_relations(db, id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

    # Scoping check
    if current_user.role == RoleEnum.VOLUNTEER and task.assigned_to != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    return _build_task_out(task)


@router.post("/{id}/accept", response_model=TaskOut)
async def accept_task(
    id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_volunteer),
):
    task = await _get_task_with_relations(db, id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    if task.assigned_to != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only accept tasks assigned to you")

    valid_targets = VALID_TASK_TRANSITIONS.get(task.status, [])
    if TaskStatusEnum.ACCEPTED.value not in valid_targets:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Illegal transition from '{task.status}' to '{TaskStatusEnum.ACCEPTED.value}'",
        )

    task.status = TaskStatusEnum.ACCEPTED.value
    await log_audit_event(
        db=db,
        action="accept_task",
        entity_type="task",
        entity_id=task.id,
        actor_id=current_user.id,
        after={"status": task.status},
    )
    await db.commit()
    await db.refresh(task)

    task_full = await _get_task_with_relations(db, task.id)
    return _build_task_out(task_full)


@router.post("/{id}/reject", response_model=TaskOut)
async def reject_task(
    id: uuid.UUID,
    reject_in: TaskRejectIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_volunteer),
):
    task = await _get_task_with_relations(db, id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    if task.assigned_to != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only reject tasks assigned to you")

    valid_targets = VALID_TASK_TRANSITIONS.get(task.status, [])
    if TaskStatusEnum.REJECTED.value not in valid_targets:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Illegal transition from '{task.status}' to '{TaskStatusEnum.REJECTED.value}'",
        )

    task.status = TaskStatusEnum.REJECTED.value
    task.reject_reason = reject_in.reject_reason

    # De-allocate resource if previously reserved
    if task.resource_id and task.allocated_quantity and task.resource:
        task.resource.allocated_quantity = max(0.0, task.resource.allocated_quantity - task.allocated_quantity)

    # Notify assigner if known
    if task.assigned_by:
        await dispatch_notification(
            db=db,
            user_id=task.assigned_by,
            type="task_rejected",
            title=f"Task Rejected: {task.title}",
            body=f"Volunteer {current_user.full_name} rejected the task. Reason: {reject_in.reject_reason}",
            link=f"/coordinator/tasks",
        )

    await log_audit_event(
        db=db,
        action="reject_task",
        entity_type="task",
        entity_id=task.id,
        actor_id=current_user.id,
        after={"reason": reject_in.reject_reason},
    )
    await db.commit()

    task_full = await _get_task_with_relations(db, task.id)
    return _build_task_out(task_full)


@router.post("/{id}/progress", response_model=TaskOut)
async def update_task_progress(
    id: uuid.UUID,
    progress_in: TaskProgressIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_volunteer),
):
    task = await _get_task_with_relations(db, id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    if task.assigned_to != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")

    target_status = progress_in.status
    valid_targets = VALID_TASK_TRANSITIONS.get(task.status, [])
    if target_status not in valid_targets and task.status != target_status:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Illegal transition from '{task.status}' to '{target_status}'",
        )

    task.status = target_status
    if progress_in.progress_notes:
        existing_notes = f"{task.progress_notes}\n" if task.progress_notes else ""
        task.progress_notes = f"{existing_notes}[{datetime.now(timezone.utc).strftime('%H:%M')}] {progress_in.progress_notes}".strip()

    await log_audit_event(
        db=db,
        action="task_progress",
        entity_type="task",
        entity_id=task.id,
        actor_id=current_user.id,
        after={"status": task.status, "notes": progress_in.progress_notes},
    )
    await db.commit()

    task_full = await _get_task_with_relations(db, task.id)
    return _build_task_out(task_full)


@router.post("/{id}/evidence", response_model=TaskEvidenceOut, status_code=status.HTTP_201_CREATED)
async def add_task_evidence(
    id: uuid.UUID,
    evidence_in: TaskEvidenceCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_volunteer),
):
    task = await _get_task_with_relations(db, id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    if task.assigned_to != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")

    evidence = TaskEvidence(
        task_id=task.id,
        file_path=evidence_in.file_path,
        mime_type=evidence_in.mime_type,
        note=evidence_in.note,
        uploaded_by=current_user.id,
    )
    db.add(evidence)
    await db.commit()
    await db.refresh(evidence)

    return TaskEvidenceOut(
        id=evidence.id,
        task_id=evidence.task_id,
        file_path=evidence.file_path,
        mime_type=evidence.mime_type,
        note=evidence.note,
        uploaded_by=evidence.uploaded_by,
        created_at=evidence.created_at,
    )


@router.post("/{id}/complete", response_model=TaskOut)
async def complete_task(
    id: uuid.UUID,
    complete_in: Optional[TaskCompleteIn] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_volunteer),
):
    task = await _get_task_with_relations(db, id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    if task.assigned_to != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")

    valid_targets = VALID_TASK_TRANSITIONS.get(task.status, [])
    if TaskStatusEnum.COMPLETED.value not in valid_targets:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Illegal transition from '{task.status}' to '{TaskStatusEnum.COMPLETED.value}'",
        )

    task.status = TaskStatusEnum.COMPLETED.value
    task.completed_at = datetime.now(timezone.utc)
    if complete_in and complete_in.completion_notes:
        existing = f"{task.progress_notes}\n" if task.progress_notes else ""
        task.progress_notes = f"{existing}[Completed] {complete_in.completion_notes}".strip()

    # Notify assigner / coordinator
    if task.assigned_by:
        await dispatch_notification(
            db=db,
            user_id=task.assigned_by,
            type="task_completed",
            title=f"Task Completed: {task.title}",
            body=f"Volunteer {current_user.full_name} completed task '{task.title}'. Awaiting your verification.",
            link=f"/coordinator/tasks",
        )

    await log_audit_event(
        db=db,
        action="complete_task",
        entity_type="task",
        entity_id=task.id,
        actor_id=current_user.id,
        after={"status": task.status, "completed_at": task.completed_at.isoformat()},
    )
    await db.commit()

    task_full = await _get_task_with_relations(db, task.id)
    return _build_task_out(task_full)


@router.post("/{id}/confirm", response_model=TaskOut)
async def confirm_task(
    id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_coordinator_or_admin),
):
    task = await _get_task_with_relations(db, id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

    valid_targets = VALID_TASK_TRANSITIONS.get(task.status, [])
    if TaskStatusEnum.CONFIRMED.value not in valid_targets:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Illegal transition from '{task.status}' to '{TaskStatusEnum.CONFIRMED.value}'",
        )

    task.status = TaskStatusEnum.CONFIRMED.value
    task.confirmed_by = current_user.id
    task.confirmed_at = datetime.now(timezone.utc)

    # Notify volunteer that their work was confirmed
    await dispatch_notification(
        db=db,
        user_id=task.assigned_to,
        type="task_confirmed",
        title=f"Task Confirmed: {task.title}",
        body=f"Coordinator {current_user.full_name} confirmed completion of your task '{task.title}'. Thank you for your service!",
        link=f"/volunteer",
    )

    await log_audit_event(
        db=db,
        action="confirm_task",
        entity_type="task",
        entity_id=task.id,
        actor_id=current_user.id,
        after={"confirmed_by": str(current_user.id)},
    )
    await db.commit()

    task_full = await _get_task_with_relations(db, task.id)
    return _build_task_out(task_full)


@router.post("/{id}/cancel", response_model=TaskOut)
async def cancel_task(
    id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_coordinator_or_admin),
):
    task = await _get_task_with_relations(db, id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

    valid_targets = VALID_TASK_TRANSITIONS.get(task.status, [])
    if TaskStatusEnum.CANCELLED.value not in valid_targets:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Illegal transition from '{task.status}' to '{TaskStatusEnum.CANCELLED.value}'",
        )

    task.status = TaskStatusEnum.CANCELLED.value

    # Restore resource allocation if still assigned/in progress
    if task.resource_id and task.allocated_quantity and task.resource:
        task.resource.allocated_quantity = max(0.0, task.resource.allocated_quantity - task.allocated_quantity)

    # Notify volunteer
    await dispatch_notification(
        db=db,
        user_id=task.assigned_to,
        type="task_cancelled",
        title=f"Task Cancelled: {task.title}",
        body=f"Task '{task.title}' has been cancelled by the response coordinator.",
        link=f"/volunteer",
    )

    await log_audit_event(
        db=db,
        action="cancel_task",
        entity_type="task",
        entity_id=task.id,
        actor_id=current_user.id,
        after={"status": task.status},
    )
    await db.commit()

    task_full = await _get_task_with_relations(db, task.id)
    return _build_task_out(task_full)
