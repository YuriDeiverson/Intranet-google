"""feriados situacao e auditoria

Revision ID: 46d84045ba71
Revises: 46c6d4cd6077
Create Date: 2026-12-22 15:00:47.284438

"""
from alembic import op
import sqlalchemy as sa


revision = '46d84045ba71'
down_revision = '46c6d4cd6077'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table('feriados_auditoria',
    sa.Column('feriado_id', sa.Uuid(), nullable=True),
    sa.Column('acao', sa.String(length=20), nullable=False),
    sa.Column('usuario_id', sa.Uuid(), nullable=True),
    sa.Column('detalhes', sa.JSON(), nullable=False),
    sa.Column('id', sa.Uuid(), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('(CURRENT_TIMESTAMP)'), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('(CURRENT_TIMESTAMP)'), nullable=False),
    sa.ForeignKeyConstraint(['feriado_id'], ['feriados_operacao.id'], ondelete='SET NULL'),
    sa.ForeignKeyConstraint(['usuario_id'], ['usuarios.id'], ondelete='SET NULL'),
    sa.PrimaryKeyConstraint('id')
    )
    op.add_column('feriados_operacao', sa.Column('situacao', sa.String(length=20), server_default='confirmado', nullable=False))


def downgrade() -> None:
    op.drop_column('feriados_operacao', 'situacao')
    op.drop_table('feriados_auditoria')
