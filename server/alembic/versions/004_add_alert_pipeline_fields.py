"""add alert ingestion pipeline and approval workflow fields

Revision ID: 004_alert_pipeline
Revises: 003_ai_feedback
Create Date: 2026-12-04 19:40:00

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '004_alert_pipeline'
down_revision: Union[str, None] = '003_ai_feedback'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table('alerts') as batch_op:
        batch_op.add_column(sa.Column('status', sa.String(length=20), nullable=False, server_default='published'))
        batch_op.add_column(sa.Column('source', sa.String(length=20), nullable=False, server_default='manual'))
        batch_op.add_column(sa.Column('external_id', sa.String(length=128), nullable=True))
        batch_op.add_column(sa.Column('raw_data', sa.Text(), nullable=True))
        batch_op.add_column(sa.Column('reviewed_by', sa.Uuid(), nullable=True))
        batch_op.add_column(sa.Column('reviewed_at', sa.DateTime(timezone=True), nullable=True))
        batch_op.add_column(sa.Column('reject_reason', sa.Text(), nullable=True))
        batch_op.create_foreign_key(
            'fk_alerts_reviewed_by_users',
            'users',
            ['reviewed_by'],
            ['id'],
            ondelete='SET NULL',
        )
        batch_op.create_index(op.f('ix_alerts_status'), ['status'], unique=False)
        batch_op.create_index(op.f('ix_alerts_source'), ['source'], unique=False)
        batch_op.create_index(op.f('ix_alerts_external_id'), ['external_id'], unique=True)
        batch_op.create_index(op.f('ix_alerts_reviewed_by'), ['reviewed_by'], unique=False)


def downgrade() -> None:
    with op.batch_alter_table('alerts') as batch_op:
        batch_op.drop_index(op.f('ix_alerts_reviewed_by'))
        batch_op.drop_index(op.f('ix_alerts_external_id'))
        batch_op.drop_index(op.f('ix_alerts_source'))
        batch_op.drop_index(op.f('ix_alerts_status'))
        batch_op.drop_constraint('fk_alerts_reviewed_by_users', type_='foreignkey')
        batch_op.drop_column('reject_reason')
        batch_op.drop_column('reviewed_at')
        batch_op.drop_column('reviewed_by')
        batch_op.drop_column('raw_data')
        batch_op.drop_column('external_id')
        batch_op.drop_column('source')
        batch_op.drop_column('status')
