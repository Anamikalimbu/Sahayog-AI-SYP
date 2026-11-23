import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.core.rbac import require_admin
from app.db.session import get_db
from app.models.department import Department
from app.models.user import User
from app.schemas.department import DepartmentCreate, DepartmentUpdate, DepartmentOut
from app.schemas.common import MessageResponse
from app.services.audit import log_audit_event

router = APIRouter(prefix="/departments", tags=["Departments"])


@router.get("", response_model=List[DepartmentOut])
async def list_departments(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """List all response departments and disaster response units."""
    result = await db.execute(select(Department).order_by(Department.name.asc()))
    departments = result.scalars().all()
    return [DepartmentOut.model_validate(d) for d in departments]


@router.post("", response_model=DepartmentOut, status_code=status.HTTP_201_CREATED)
async def create_department(
    dept_in: DepartmentCreate,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Admin endpoint to create a response department."""
    existing = await db.execute(select(Department).where(Department.name == dept_in.name))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Department name already exists.")

    new_dept = Department(
        name=dept_in.name,
        district=dept_in.district,
        description=dept_in.description
    )
    db.add(new_dept)
    await db.flush()

    await log_audit_event(
        db=db,
        action="department_created",
        entity_type="department",
        entity_id=new_dept.id,
        actor_id=current_user.id,
        after={"name": new_dept.name, "district": new_dept.district}
    )
    await db.commit()
    await db.refresh(new_dept)

    return DepartmentOut.model_validate(new_dept)


@router.get("/{dept_id}", response_model=DepartmentOut)
async def get_department(
    dept_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get department details by ID."""
    result = await db.execute(select(Department).where(Department.id == dept_id))
    dept = result.scalar_one_or_none()
    if not dept:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found.")
    return DepartmentOut.model_validate(dept)


@router.patch("/{dept_id}", response_model=DepartmentOut)
async def update_department(
    dept_id: uuid.UUID,
    dept_in: DepartmentUpdate,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Admin endpoint to update department details."""
    result = await db.execute(select(Department).where(Department.id == dept_id))
    dept = result.scalar_one_or_none()
    if not dept:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found.")

    if dept_in.name is not None:
        dept.name = dept_in.name
    if dept_in.district is not None:
        dept.district = dept_in.district
    if dept_in.description is not None:
        dept.description = dept_in.description

    await log_audit_event(
        db=db,
        action="department_updated",
        entity_type="department",
        entity_id=dept.id,
        actor_id=current_user.id
    )
    await db.commit()
    await db.refresh(dept)
    return DepartmentOut.model_validate(dept)


@router.delete("/{dept_id}", response_model=MessageResponse)
async def delete_department(
    dept_id: uuid.UUID,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Admin endpoint to delete a response department."""
    result = await db.execute(select(Department).where(Department.id == dept_id))
    dept = result.scalar_one_or_none()
    if not dept:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found.")

    await db.delete(dept)
    await log_audit_event(
        db=db,
        action="department_deleted",
        entity_type="department",
        entity_id=dept_id,
        actor_id=current_user.id
    )
    await db.commit()
    return MessageResponse(message="Department deleted successfully.")
