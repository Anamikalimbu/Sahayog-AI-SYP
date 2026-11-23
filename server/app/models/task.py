import enum
import uuid
from datetime import datetime
from typing import Optional, List
from sqlalchemy import String, Text, Float, DateTime, ForeignKey, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import TimeStampedUUIDModel


class TaskStatusEnum(str, enum.Enum):
    ASSIGNED = "assigned"
    ACCEPTED = "accepted"
    REJECTED = "rejected"
    ON_THE_WAY = "on_the_way"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CONFIRMED = "confirmed"
    CANCELLED = "cancelled"


# Allowed state transitions dictionary
VALID_TASK_TRANSITIONS = {
    TaskStatusEnum.ASSIGNED.value: [TaskStatusEnum.ACCEPTED.value, TaskStatusEnum.REJECTED.value, TaskStatusEnum.CANCELLED.value],
    TaskStatusEnum.ACCEPTED.value: [TaskStatusEnum.ON_THE_WAY.value, TaskStatusEnum.IN_PROGRESS.value, TaskStatusEnum.CANCELLED.value],
    TaskStatusEnum.ON_THE_WAY.value: [TaskStatusEnum.IN_PROGRESS.value, TaskStatusEnum.CANCELLED.value],
    TaskStatusEnum.IN_PROGRESS.value: [TaskStatusEnum.COMPLETED.value, TaskStatusEnum.CANCELLED.value],
    TaskStatusEnum.COMPLETED.value: [TaskStatusEnum.CONFIRMED.value, TaskStatusEnum.IN_PROGRESS.value], # Coordinator can confirm or request rework
    TaskStatusEnum.REJECTED.value: [TaskStatusEnum.ASSIGNED.value], # Can be re-assigned
    TaskStatusEnum.CONFIRMED.value: [], # Terminal state
    TaskStatusEnum.CANCELLED.value: [], # Terminal state
}


class Task(TimeStampedUUIDModel):
    __tablename__ = "tasks"

    incident_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("incidents.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    assigned_to: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    assigned_by: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )
    resource_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid,
        ForeignKey("resources.id", ondelete="SET NULL"),
        nullable=True
    )
    allocated_quantity: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    priority: Mapped[str] = mapped_column(String(50), default="medium", nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(50), default="assigned", nullable=False, index=True)
    due_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    reject_reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    progress_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    confirmed_by: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )
    confirmed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Relationships
    incident: Mapped["Incident"] = relationship("Incident")
    assignee: Mapped["User"] = relationship("User", foreign_keys=[assigned_to])
    assigner: Mapped[Optional["User"]] = relationship("User", foreign_keys=[assigned_by])
    resource: Mapped[Optional["Resource"]] = relationship("Resource")
    evidence: Mapped[List["TaskEvidence"]] = relationship("TaskEvidence", back_populates="task", cascade="all, delete-orphan")


class TaskEvidence(TimeStampedUUIDModel):
    __tablename__ = "task_evidence"

    task_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("tasks.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    file_path: Mapped[str] = mapped_column(String(500), nullable=False)
    mime_type: Mapped[str] = mapped_column(String(100), nullable=False)
    note: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    uploaded_by: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    task: Mapped["Task"] = relationship("Task", back_populates="evidence")
