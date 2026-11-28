import uuid
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func, or_
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_db, get_current_user
from app.core.rbac import require_coordinator_or_admin, require_admin
from app.models.user import User
from app.models.resource import Resource, ResourceType, ResourceTypeEnum
from app.services.audit import log_audit_event
from app.services.resource_prioritization import compute_resource_prioritization, allocate_resource_units
from app.schemas.resource import ResourceCreate, ResourceUpdate, ResourceOut, ResourceAllocationIn
from app.schemas.common import PaginatedResponse

router = APIRouter(prefix="/resources", tags=["Resources"])


@router.get("/prioritization")
async def get_resource_prioritization(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_coordinator_or_admin),
):
    """AI-powered resource prioritization engine: evaluates active incidents, urgent needs,
    casualty risks, and depot proximity to suggest optimal dispatch priorities and deficit alerts.
    """
    return await compute_resource_prioritization(db)



@router.get("/types", response_model=List[str])
async def list_available_resource_types(
    db: AsyncSession = Depends(get_db),
):
    """Retrieve allowed active resource types for resource forms and filters."""
    stmt = select(ResourceType.name).where(ResourceType.is_active == True).order_by(ResourceType.name.asc())
    res = await db.execute(stmt)
    names = res.scalars().all()
    if not names:
        return [t.value for t in ResourceTypeEnum]
    return list(names)


@router.get("", response_model=PaginatedResponse[ResourceOut])
async def list_resources(
    resource_type: Optional[str] = Query(None, description="Filter by resource type"),
    availability: Optional[str] = Query(None, description="Filter by availability"),
    low_stock_only: bool = Query(False, description="Filter only low stock items"),
    search: Optional[str] = Query(None, description="Search by name, location, or provider"),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(Resource).where(Resource.is_active == True)

    if resource_type:
        query = query.where(Resource.resource_type == resource_type)
    if availability:
        query = query.where(Resource.availability == availability)
    if low_stock_only:
        # available_quantity <= low_stock_threshold
        query = query.where((Resource.quantity - Resource.allocated_quantity) <= Resource.low_stock_threshold)
    if search:
        search_filter = f"%{search.strip()}%"
        query = query.where(
            or_(
                Resource.name.ilike(search_filter),
                Resource.location_text.ilike(search_filter),
                Resource.provider_org.ilike(search_filter),
            )
        )

    # Count total
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar_one()

    # Pagination & sorting
    offset = (page - 1) * page_size
    query = query.order_by(Resource.created_at.desc()).offset(offset).limit(page_size)
    result = await db.execute(query)
    items = result.scalars().all()

    # Enrich model properties
    out_items = []
    for item in items:
        out = ResourceOut(
            id=item.id,
            name=item.name,
            resource_type=item.resource_type,
            quantity=item.quantity,
            unit=item.unit,
            allocated_quantity=item.allocated_quantity,
            available_quantity=item.available_quantity,
            latitude=item.latitude,
            longitude=item.longitude,
            location_text=item.location_text,
            contact_info=item.contact_info,
            availability=item.availability,
            low_stock_threshold=item.low_stock_threshold,
            provider_org=item.provider_org,
            department_id=item.department_id,
            image_path=item.image_path,
            is_low_stock=item.is_low_stock,
            is_active=item.is_active,
            created_at=item.created_at,
            updated_at=item.updated_at,
        )
        out_items.append(out)

    return PaginatedResponse[ResourceOut](
        items=out_items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size if total > 0 else 1,
    )


@router.post("", response_model=ResourceOut, status_code=status.HTTP_201_CREATED)
async def create_resource(
    resource_in: ResourceCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_coordinator_or_admin),
):
    # Validate resource type against active types
    stmt = select(ResourceType.name).where(ResourceType.is_active == True)
    res = await db.execute(stmt)
    allowed = set(res.scalars().all()) or {t.value for t in ResourceTypeEnum}
    if resource_in.resource_type.lower() not in allowed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Resource type '{resource_in.resource_type}' is not recognized or deactivated. Allowed types: {sorted(list(allowed))}"
        )

    resource = Resource(
        name=resource_in.name,
        resource_type=resource_in.resource_type,
        quantity=resource_in.quantity,
        unit=resource_in.unit,
        allocated_quantity=0.0,
        latitude=resource_in.latitude,
        longitude=resource_in.longitude,
        location_text=resource_in.location_text,
        contact_info=resource_in.contact_info,
        availability=resource_in.availability,
        low_stock_threshold=resource_in.low_stock_threshold,
        provider_org=resource_in.provider_org,
        department_id=resource_in.department_id,
        image_path=resource_in.image_path,
        is_active=True,
    )
    db.add(resource)
    await db.flush()

    # Audit log
    await log_audit_event(
        db=db,
        action="create_resource",
        entity_type="resource",
        entity_id=resource.id,
        actor_id=current_user.id,
        after={"name": resource.name, "type": resource.resource_type, "quantity": resource.quantity},
    )
    await db.commit()
    await db.refresh(resource)

    return ResourceOut(
        id=resource.id,
        name=resource.name,
        resource_type=resource.resource_type,
        quantity=resource.quantity,
        unit=resource.unit,
        allocated_quantity=resource.allocated_quantity,
        available_quantity=resource.available_quantity,
        latitude=resource.latitude,
        longitude=resource.longitude,
        location_text=resource.location_text,
        contact_info=resource.contact_info,
        availability=resource.availability,
        low_stock_threshold=resource.low_stock_threshold,
        provider_org=resource.provider_org,
        department_id=resource.department_id,
        image_path=resource.image_path,
        is_low_stock=resource.is_low_stock,
        is_active=resource.is_active,
        created_at=resource.created_at,
        updated_at=resource.updated_at,
    )


@router.get("/{id}", response_model=ResourceOut)
async def get_resource(
    id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Resource).where(Resource.id == id, Resource.is_active == True))
    resource = result.scalar_one_or_none()
    if not resource:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")

    return ResourceOut(
        id=resource.id,
        name=resource.name,
        resource_type=resource.resource_type,
        quantity=resource.quantity,
        unit=resource.unit,
        allocated_quantity=resource.allocated_quantity,
        available_quantity=resource.available_quantity,
        latitude=resource.latitude,
        longitude=resource.longitude,
        location_text=resource.location_text,
        contact_info=resource.contact_info,
        availability=resource.availability,
        low_stock_threshold=resource.low_stock_threshold,
        provider_org=resource.provider_org,
        department_id=resource.department_id,
        image_path=resource.image_path,
        is_low_stock=resource.is_low_stock,
        is_active=resource.is_active,
        created_at=resource.created_at,
        updated_at=resource.updated_at,
    )


@router.post("/{id}/allocate", response_model=ResourceOut)
async def allocate_resource(
    id: uuid.UUID,
    payload: ResourceAllocationIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_coordinator_or_admin),
):
    """Allocate units of this resource to a specific incident report based on AI priority triage."""
    try:
        updated_resource = await allocate_resource_units(
            db=db,
            resource_id=id,
            incident_id=payload.incident_id,
            quantity=payload.quantity,
            actor_id=current_user.id,
            notes=payload.notes,
        )
        return ResourceOut(
            id=updated_resource.id,
            name=updated_resource.name,
            resource_type=updated_resource.resource_type,
            quantity=updated_resource.quantity,
            unit=updated_resource.unit,
            allocated_quantity=updated_resource.allocated_quantity,
            available_quantity=updated_resource.available_quantity,
            latitude=updated_resource.latitude,
            longitude=updated_resource.longitude,
            location_text=updated_resource.location_text,
            contact_info=updated_resource.contact_info,
            availability=updated_resource.availability,
            low_stock_threshold=updated_resource.low_stock_threshold,
            provider_org=updated_resource.provider_org,
            department_id=updated_resource.department_id,
            image_path=updated_resource.image_path,
            is_low_stock=updated_resource.is_low_stock,
            is_active=updated_resource.is_active,
            created_at=updated_resource.created_at,
            updated_at=updated_resource.updated_at,
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))



@router.patch("/{id}", response_model=ResourceOut)
async def update_resource(
    id: uuid.UUID,
    resource_in: ResourceUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_coordinator_or_admin),
):
    result = await db.execute(select(Resource).where(Resource.id == id))
    resource = result.scalar_one_or_none()
    if not resource:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")

    update_data = resource_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(resource, field, value)

    await log_audit_event(
        db=db,
        action="update_resource",
        entity_type="resource",
        entity_id=resource.id,
        actor_id=current_user.id,
        after=update_data,
    )
    await db.commit()
    await db.refresh(resource)

    return ResourceOut(
        id=resource.id,
        name=resource.name,
        resource_type=resource.resource_type,
        quantity=resource.quantity,
        unit=resource.unit,
        allocated_quantity=resource.allocated_quantity,
        available_quantity=resource.available_quantity,
        latitude=resource.latitude,
        longitude=resource.longitude,
        location_text=resource.location_text,
        contact_info=resource.contact_info,
        availability=resource.availability,
        low_stock_threshold=resource.low_stock_threshold,
        provider_org=resource.provider_org,
        department_id=resource.department_id,
        image_path=resource.image_path,
        is_low_stock=resource.is_low_stock,
        is_active=resource.is_active,
        created_at=resource.created_at,
        updated_at=resource.updated_at,
    )


@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_resource(
    id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    result = await db.execute(select(Resource).where(Resource.id == id))
    resource = result.scalar_one_or_none()
    if not resource:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")

    resource.is_active = False
    await log_audit_event(
        db=db,
        action="delete_resource",
        entity_type="resource",
        entity_id=resource.id,
        actor_id=current_user.id,
        after={"name": resource.name},
    )
    await db.commit()
    return None
