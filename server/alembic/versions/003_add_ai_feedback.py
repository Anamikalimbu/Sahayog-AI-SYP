"""add ai feedback model

Revision ID: 003_ai_feedback
Revises: 002_system_settings
Create Date: 2026-11-29 12:00:00

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '003_ai_feedback'
down_revision: Union[str, None] = '002_system_settings'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'ai_feedback',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('incident_id', sa.Uuid(), nullable=False),
        sa.Column('coordinator_id', sa.Uuid(), nullable=True),
        sa.Column('crisis_type_verdict', sa.String(length=20), nullable=False, server_default='correct'),
        sa.Column('crisis_type_corrected', sa.String(length=50), nullable=True),
        sa.Column('people_affected_verdict', sa.String(length=20), nullable=False, server_default='correct'),
        sa.Column('people_affected_corrected', sa.Integer(), nullable=True),
        sa.Column('needs_verdict', sa.String(length=20), nullable=False, server_default='correct'),
        sa.Column('needs_corrected', sa.JSON(), nullable=True),
        sa.Column('vulnerable_groups_verdict', sa.String(length=20), nullable=False, server_default='correct'),
        sa.Column('vulnerable_groups_corrected', sa.JSON(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['incident_id'], ['incidents.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['coordinator_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_ai_feedback_id'), 'ai_feedback', ['id'], unique=False)
    op.create_index(op.f('ix_ai_feedback_incident_id'), 'ai_feedback', ['incident_id'], unique=False)
    op.create_index(op.f('ix_ai_feedback_coordinator_id'), 'ai_feedback', ['coordinator_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_ai_feedback_coordinator_id'), table_name='ai_feedback')
    op.drop_index(op.f('ix_ai_feedback_incident_id'), table_name='ai_feedback')
    op.drop_index(op.f('ix_ai_feedback_id'), table_name='ai_feedback')
    op.drop_table('ai_feedback')
