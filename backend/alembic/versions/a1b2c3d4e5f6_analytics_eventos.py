"""analytics eventos

Revision ID: a1b2c3d4e5f6
Revises: 46d84045ba71
Create Date: 2026-12-22
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, None] = '46d84045ba71'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'analytics_eventos',
        sa.Column('usuario_id', sa.Uuid(), nullable=True),
        sa.Column('tipo', sa.String(length=30), nullable=False),
        sa.Column('pagina', sa.String(length=60), nullable=True),
        sa.Column('dispositivo', sa.String(length=20), nullable=True),
        sa.Column('duracao_seg', sa.Integer(), nullable=True),
        sa.Column('criado_em', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.ForeignKeyConstraint(['usuario_id'], ['usuarios.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_analytics_eventos_usuario_id', 'analytics_eventos', ['usuario_id'])
    op.create_index('ix_analytics_eventos_tipo', 'analytics_eventos', ['tipo'])
    op.create_index('ix_analytics_eventos_criado_em', 'analytics_eventos', ['criado_em'])


def downgrade() -> None:
    op.drop_index('ix_analytics_eventos_criado_em', table_name='analytics_eventos')
    op.drop_index('ix_analytics_eventos_tipo', table_name='analytics_eventos')
    op.drop_index('ix_analytics_eventos_usuario_id', table_name='analytics_eventos')
    op.drop_table('analytics_eventos')
