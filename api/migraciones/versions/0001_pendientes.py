"""pendientes: la tabla que ya existía

Revision ID: 0001
Revises:
"""

import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None


def upgrade() -> None:
    # En Neon y en tu pendientes.db la tabla ya existe (la creó create_all)
    if sa.inspect(op.get_bind()).has_table("pendiente"):
        return
    op.create_table(
        "pendiente",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("texto", sa.String(length=120), nullable=False),
        sa.Column("hecho", sa.Boolean(), nullable=False),
        sa.Column("creado", sa.String(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("pendiente")
