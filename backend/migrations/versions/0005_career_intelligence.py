"""career intelligence

Revision ID: 0005
Revises: 0004
Create Date: 2026-12-15 09:36:52.919450

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "0005"
down_revision: str | Sequence[str] | None = "0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""

    op.create_table(
        "career_states",
        sa.Column("settings", sa.LargeBinary(), nullable=False),
        sa.Column("next_run", sa.DateTime(timezone=True), nullable=True),
        sa.Column("monitor", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("reports", sa.LargeBinary(), nullable=False),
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
        op.f("ix_career_states_next_run"), "career_states", ["next_run"], unique=False
    )
    op.create_index(
        op.f("ix_career_states_owner_id"), "career_states", ["owner_id"], unique=False
    )
    op.create_table(
        "resumes",
        sa.Column("checksum", sa.String(), nullable=False),
        sa.Column("filename", sa.LargeBinary(), nullable=False),
        sa.Column("original", sa.LargeBinary(), nullable=False),
        sa.Column("extracted", sa.LargeBinary(), nullable=False),
        sa.Column("profile", sa.LargeBinary(), nullable=False),
        sa.Column("reviewed", sa.Boolean(), nullable=False),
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
        sa.UniqueConstraint("owner_id", "checksum"),
    )
    op.create_index(op.f("ix_resumes_owner_id"), "resumes", ["owner_id"], unique=False)
    op.add_column("opportunities", sa.Column("source_key", sa.String(), nullable=True))
    op.add_column(
        "opportunities",
        sa.Column(
            "listing",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default="{}",
            nullable=False,
        ),
    )
    op.add_column(
        "opportunities", sa.Column("tracking", sa.LargeBinary(), nullable=True)
    )
    op.create_index(
        "ix_opportunity_pipeline", "opportunities", ["owner_id", "status"], unique=False
    )
    op.create_unique_constraint("uq_job_owner_id", "opportunities", ["owner_id", "id"])
    op.create_unique_constraint(
        "uq_job_owner_source", "opportunities", ["owner_id", "source_key"]
    )

    op.create_table(
        "career_events",
        sa.Column("job_id", sa.Uuid(), nullable=False),
        sa.Column("kind", sa.String(), nullable=False),
        sa.Column("detail", sa.LargeBinary(), nullable=False),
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
            ["owner_id", "job_id"],
            ["opportunities.owner_id", "opportunities.id"],
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(["owner_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_career_events_owner_id"), "career_events", ["owner_id"], unique=False
    )
    op.create_index(
        "ix_career_timeline",
        "career_events",
        ["owner_id", "job_id", "created_at"],
        unique=False,
    )

    for table in ("career_states", "resumes", "career_events"):
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
        op.execute(f"ALTER TABLE {table} FORCE ROW LEVEL SECURITY")
        match = "owner_id = nullif(current_setting('nexus.owner_id', true), '')::uuid"
        op.execute(
            f"CREATE POLICY owner_only ON {table} USING ({match}) WITH CHECK ({match})"
        )


def downgrade() -> None:
    """Downgrade schema."""

    op.drop_index("ix_career_timeline", table_name="career_events")
    op.drop_index(op.f("ix_career_events_owner_id"), table_name="career_events")
    op.drop_table("career_events")
    op.drop_constraint("uq_job_owner_source", "opportunities", type_="unique")

    op.drop_constraint("uq_job_owner_id", "opportunities", type_="unique")
    op.drop_index("ix_opportunity_pipeline", table_name="opportunities")
    op.drop_column("opportunities", "tracking")
    op.drop_column("opportunities", "listing")
    op.drop_column("opportunities", "source_key")

    op.drop_index(op.f("ix_resumes_owner_id"), table_name="resumes")
    op.drop_table("resumes")
    op.drop_index(op.f("ix_career_states_owner_id"), table_name="career_states")
    op.drop_index(op.f("ix_career_states_next_run"), table_name="career_states")
    op.drop_table("career_states")
