"""usuarios: la tabla, y de quién es cada pendiente y cada gasto

Revision ID: 0003
Revises: 883167fbe608
"""

import sqlalchemy as sa
from alembic import op

revision = "0003"
down_revision = "883167fbe608"  # tu migración de la nota (19·E2)


def upgrade() -> None:
    op.create_table(
        "usuario",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("correo", sa.String(length=120), nullable=False),
        sa.Column("contrasena_hash", sa.String(length=200), nullable=False),
    )
    # unique: no puede haber dos cuentas con el mismo correo
    op.create_index("ix_usuario_correo", "usuario", ["correo"], unique=True)

    # A pendiente y a gasto les agrega la columna usuario_id (vacía en los de antes)
    for tabla in ("pendiente", "gasto"):
        with op.batch_alter_table(tabla) as batch_op:
            batch_op.add_column(sa.Column("usuario_id", sa.String(), nullable=True))
            batch_op.create_index(f"ix_{tabla}_usuario_id", ["usuario_id"])
            batch_op.create_foreign_key(f"fk_{tabla}_usuario", "usuario", ["usuario_id"], ["id"])


def downgrade() -> None:
    for tabla in ("pendiente", "gasto"):
        with op.batch_alter_table(tabla) as batch_op:
            batch_op.drop_constraint(f"fk_{tabla}_usuario", type_="foreignkey")
            batch_op.drop_index(f"ix_{tabla}_usuario_id")
            batch_op.drop_column("usuario_id")
    op.drop_index("ix_usuario_correo", table_name="usuario")
    op.drop_table("usuario")
