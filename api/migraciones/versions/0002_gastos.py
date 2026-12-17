"""gastos: la tabla nueva

Revision ID: 0002
Revises: 0001
"""

import sqlalchemy as sa
from alembic import op

revision = "0002"
down_revision = "0001"


def upgrade() -> None:
    op.create_table(
        "gasto",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("concepto", sa.String(length=60), nullable=False),
        sa.Column("monto", sa.Float(), nullable=False),
        sa.Column("categoria", sa.String(length=20), nullable=False),
        sa.Column("fecha", sa.Date(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("gasto")
