"""add system settings and resource types

Revision ID: 002_system_settings
Revises: 001_phase1_init
Create Date: 2026-11-28 11:15:00

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '002_system_settings'
down_revision: Union[str, None] = '001_phase1_init'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Create system_settings table
    op.create_table(
        'system_settings',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('ai_confidence_threshold', sa.Float(), nullable=False, server_default='0.70'),
        sa.Column('duplicate_radius_meters', sa.Float(), nullable=False, server_default='1000.0'),
        sa.Column('duplicate_window_hours', sa.Integer(), nullable=False, server_default='24'),
        sa.Column('auto_approve_volunteers', sa.Boolean(), nullable=False, server_default=sa.text('false')),
        sa.Column('rate_limit_max_per_min', sa.Integer(), nullable=False, server_default='60'),
        sa.Column('audit_log_retention_days', sa.Integer(), nullable=False, server_default='365'),
        sa.Column('demo_mode', sa.Boolean(), nullable=False, server_default=sa.text('true')),
        sa.Column('updated_by', sa.Uuid(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['updated_by'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_system_settings_id'), 'system_settings', ['id'], unique=False)

    # 2. Create resource_types table
    op.create_table(
        'resource_types',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('name', sa.String(length=100), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default=sa.text('true')),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_resource_types_id'), 'resource_types', ['id'], unique=False)
    op.create_index(op.f('ix_resource_types_name'), 'resource_types', ['name'], unique=True)
    op.create_index(op.f('ix_resource_types_is_active'), 'resource_types', ['is_active'], unique=False)


def downgrade() -> None:
    op.drop_table('resource_types')
    op.drop_table('system_settings')
