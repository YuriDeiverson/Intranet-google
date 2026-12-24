"""feed_topics auditoria contest

Revision ID: 4199648f005a
Revises: a1b2c3d4e5f6
Create Date: 2026-12-23 13:25:32.543088

"""
from alembic import op
import sqlalchemy as sa


revision = '4199648f005a'
down_revision = 'a1b2c3d4e5f6'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table('auditoria_logs',
    sa.Column('criado_em', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('ator_id', sa.Uuid(), nullable=True),
    sa.Column('ator_nome', sa.String(length=200), nullable=False),
    sa.Column('ator_role', sa.String(length=30), nullable=False),
    sa.Column('acao', sa.String(length=30), nullable=False),
    sa.Column('modulo', sa.String(length=40), nullable=False),
    sa.Column('alvo', sa.String(length=250), nullable=False),
    sa.Column('resumo', sa.String(length=500), nullable=False),
    sa.Column('detalhes', sa.Text(), nullable=True),
    sa.Column('id', sa.Uuid(), nullable=False),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_table('feed_topics',
    sa.Column('label', sa.String(length=120), nullable=False),
    sa.Column('hashtag', sa.String(length=80), nullable=False),
    sa.Column('descricao', sa.Text(), nullable=True),
    sa.Column('cor', sa.String(length=40), nullable=False),
    sa.Column('ativo', sa.Boolean(), nullable=False),
    sa.Column('criado_por_dp', sa.Boolean(), nullable=False),
    sa.Column('id', sa.Uuid(), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('hashtag')
    )
    op.add_column('campanhas', sa.Column('contest_hashtag', sa.String(length=80), nullable=True))
    op.add_column('campanhas', sa.Column('ranking_criteria', sa.String(length=30), server_default='curtidas', nullable=False))
    op.add_column('campanhas', sa.Column('require_photo', sa.Boolean(), server_default=sa.true(), nullable=False))
    op.add_column('campanhas', sa.Column('max_entries_per_user', sa.Integer(), server_default='1', nullable=False))
    op.add_column('publicacoes', sa.Column('topico_id', sa.Uuid(), nullable=True))
    op.create_foreign_key('fk_publicacoes_topico_id', 'publicacoes', 'feed_topics', ['topico_id'], ['id'])


def downgrade() -> None:
    op.drop_constraint('fk_publicacoes_topico_id', 'publicacoes', type_='foreignkey')
    op.drop_column('publicacoes', 'topico_id')
    op.drop_column('campanhas', 'max_entries_per_user')
    op.drop_column('campanhas', 'require_photo')
    op.drop_column('campanhas', 'ranking_criteria')
    op.drop_column('campanhas', 'contest_hashtag')
    op.drop_table('feed_topics')
    op.drop_table('auditoria_logs')
