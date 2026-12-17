"""financial_intelligence

Revision ID: 0007
Revises: 0006
Create Date: 2026-12-17 07:55:52.349985

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "0007"
down_revision: str | Sequence[str] | None = "0006"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        "finance_states",
        sa.Column("preferences", sa.LargeBinary(), nullable=False),
        sa.Column("checks", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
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
        sa.UniqueConstraint("owner_id"),
    )
    op.create_index(
        op.f("ix_finance_states_next_run"), "finance_states", ["next_run"], unique=False
    )
    op.create_index(
        op.f("ix_finance_states_owner_id"), "finance_states", ["owner_id"], unique=False
    )
    op.create_table(
        "financial_releases",
        sa.Column("identity", sa.String(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("digest", sa.String(), nullable=False),
        sa.Column("published", sa.Date(), nullable=True),
        sa.Column("provider", sa.String(), nullable=False),
        sa.Column("content", sa.LargeBinary(), nullable=False),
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
        sa.UniqueConstraint("owner_id", "identity", "version"),
    )
    op.create_index(
        "ix_finance_timeline",
        "financial_releases",
        ["owner_id", "published"],
        unique=False,
    )
    op.create_index(
        op.f("ix_financial_releases_owner_id"),
        "financial_releases",
        ["owner_id"],
        unique=False,
    )
    op.create_table(
        "finance_exercises",
        sa.Column("release_id", sa.Uuid(), nullable=False),
        sa.Column("payload", sa.LargeBinary(), nullable=False),
        sa.Column("finished", sa.DateTime(timezone=True), nullable=True),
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
            ["owner_id", "release_id"],
            ["financial_releases.owner_id", "financial_releases.id"],
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(["owner_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_finance_exercises_owner_id"),
        "finance_exercises",
        ["owner_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_finance_exercises_release_id"),
        "finance_exercises",
        ["release_id"],
        unique=False,
    )
    for table in ("finance_states", "financial_releases", "finance_exercises"):
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
        op.execute(f"ALTER TABLE {table} FORCE ROW LEVEL SECURITY")
        match = "owner_id = nullif(current_setting('nexus.owner_id', true), '')::uuid"
        op.execute(
            f"CREATE POLICY owner_only ON {table} USING ({match}) WITH CHECK ({match})"
        )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index(
        op.f("ix_finance_exercises_release_id"), table_name="finance_exercises"
    )
    op.drop_index(op.f("ix_finance_exercises_owner_id"), table_name="finance_exercises")
    op.drop_table("finance_exercises")
    op.drop_index(
        op.f("ix_financial_releases_owner_id"), table_name="financial_releases"
    )
    op.drop_index("ix_finance_timeline", table_name="financial_releases")
    op.drop_table("financial_releases")
    op.drop_index(op.f("ix_finance_states_owner_id"), table_name="finance_states")
    op.drop_index(op.f("ix_finance_states_next_run"), table_name="finance_states")
    op.drop_table("finance_states")
