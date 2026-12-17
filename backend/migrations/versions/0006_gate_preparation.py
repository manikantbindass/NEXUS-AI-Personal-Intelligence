"""gate_preparation

Revision ID: 0006
Revises: 0005
Create Date: 2026-12-16 21:49:12.588125

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0006"
down_revision: str | Sequence[str] | None = "0005"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        "gate_profiles",
        sa.Column("year", sa.Integer(), nullable=False),
        sa.Column("paper", sa.String(), nullable=False),
        sa.Column("active", sa.Boolean(), nullable=False),
        sa.Column("settings", sa.LargeBinary(), nullable=False),
        sa.Column("progress", sa.LargeBinary(), nullable=False),
        sa.Column("next_run", sa.DateTime(timezone=True), nullable=True),
        sa.Column("owner_id", sa.Uuid(), nullable=False),
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["owner_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("owner_id", "id"),
        sa.UniqueConstraint("owner_id", "paper", "year"),
    )
    op.create_index(
        op.f("ix_gate_profiles_next_run"), "gate_profiles", ["next_run"], unique=False
    )
    op.create_index(
        op.f("ix_gate_profiles_owner_id"), "gate_profiles", ["owner_id"], unique=False
    )
    op.create_index(
        "uq_gate_active",
        "gate_profiles",
        ["owner_id"],
        unique=True,
        postgresql_where=sa.text("active IS TRUE"),
    )
    op.create_table(
        "gate_materials",
        sa.Column("profile_id", sa.Uuid(), nullable=False),
        sa.Column("kind", sa.String(), nullable=False),
        sa.Column("fingerprint", sa.String(), nullable=False),
        sa.Column("body", sa.LargeBinary(), nullable=False),
        sa.Column("owner_id", sa.Uuid(), nullable=False),
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["owner_id", "profile_id"],
            ["gate_profiles.owner_id", "gate_profiles.id"],
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(["owner_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("profile_id", "kind", "fingerprint"),
    )
    op.create_index(
        op.f("ix_gate_materials_owner_id"), "gate_materials", ["owner_id"], unique=False
    )
    op.create_table(
        "gate_sessions",
        sa.Column("profile_id", sa.Uuid(), nullable=False),
        sa.Column("deadline", sa.DateTime(timezone=True), nullable=False),
        sa.Column("finished", sa.DateTime(timezone=True), nullable=True),
        sa.Column("payload", sa.LargeBinary(), nullable=False),
        sa.Column("owner_id", sa.Uuid(), nullable=False),
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["owner_id", "profile_id"],
            ["gate_profiles.owner_id", "gate_profiles.id"],
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(["owner_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_gate_history", "gate_sessions", ["profile_id", "created_at"], unique=False
    )
    op.create_index(
        op.f("ix_gate_sessions_deadline"), "gate_sessions", ["deadline"], unique=False
    )
    op.create_index(
        op.f("ix_gate_sessions_owner_id"), "gate_sessions", ["owner_id"], unique=False
    )
    op.create_index(
        "uq_gate_running",
        "gate_sessions",
        ["owner_id"],
        unique=True,
        postgresql_where=sa.text("finished IS NULL"),
    )

    for table in ("gate_profiles", "gate_materials", "gate_sessions"):
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
        op.execute(f"ALTER TABLE {table} FORCE ROW LEVEL SECURITY")
        match = "owner_id = nullif(current_setting('nexus.owner_id', true), '')::uuid"
        op.execute(
            f"CREATE POLICY owner_only ON {table} USING ({match}) WITH CHECK ({match})"
        )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index(
        "uq_gate_running",
        table_name="gate_sessions",
        postgresql_where=sa.text("finished IS NULL"),
    )
    op.drop_index(op.f("ix_gate_sessions_owner_id"), table_name="gate_sessions")
    op.drop_index(op.f("ix_gate_sessions_deadline"), table_name="gate_sessions")
    op.drop_index("ix_gate_history", table_name="gate_sessions")
    op.drop_table("gate_sessions")
    op.drop_index(op.f("ix_gate_materials_owner_id"), table_name="gate_materials")
    op.drop_table("gate_materials")
    op.drop_index(
        "uq_gate_active",
        table_name="gate_profiles",
        postgresql_where=sa.text("active IS TRUE"),
    )
    op.drop_index(op.f("ix_gate_profiles_owner_id"), table_name="gate_profiles")
    op.drop_index(op.f("ix_gate_profiles_next_run"), table_name="gate_profiles")
    op.drop_table("gate_profiles")
