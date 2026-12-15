"""google intelligence

Revision ID: 0004
Revises: 0003
Create Date: 2026-12-14 22:22:09.077602

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "0004"
down_revision: str | Sequence[str] | None = "0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""

    op.create_table(
        "google_mail",
        sa.Column("remote_id", sa.String(), nullable=False),
        sa.Column("received", sa.DateTime(timezone=True), nullable=False),
        sa.Column("category", sa.String(), nullable=False),
        sa.Column("important", sa.Boolean(), nullable=False),
        sa.Column("unread", sa.Boolean(), nullable=False),
        sa.Column("facts", sa.LargeBinary(), nullable=False),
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
        sa.UniqueConstraint("owner_id", "remote_id"),
    )
    op.create_index(
        op.f("ix_google_mail_owner_id"), "google_mail", ["owner_id"], unique=False
    )
    op.create_index(
        "ix_google_received", "google_mail", ["owner_id", "received"], unique=False
    )
    op.create_table(
        "google_reviews",
        sa.Column("action", sa.String(), nullable=False),
        sa.Column("payload", sa.LargeBinary(), nullable=False),
        sa.Column("status", sa.String(), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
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
        sa.CheckConstraint(
            "status in ('pending','rejected','expired','claimed','completed','unknown','failed')"
        ),
        sa.ForeignKeyConstraint(["owner_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_google_review",
        "google_reviews",
        ["owner_id", "status", "expires_at"],
        unique=False,
    )
    op.create_index(
        op.f("ix_google_reviews_owner_id"), "google_reviews", ["owner_id"], unique=False
    )
    op.create_table(
        "google_states",
        sa.Column("pending", sa.LargeBinary(), nullable=True),
        sa.Column(
            "preferences", postgresql.JSONB(astext_type=sa.Text()), nullable=False
        ),
        sa.Column("cursor", sa.LargeBinary(), nullable=True),
        sa.Column("events", sa.LargeBinary(), nullable=True),
        sa.Column("synced", sa.DateTime(timezone=True), nullable=True),
        sa.Column("attempted", sa.DateTime(timezone=True), nullable=True),
        sa.Column("next_run", sa.DateTime(timezone=True), nullable=True),
        sa.Column("failure", sa.String(), nullable=True),
        sa.Column("briefing", sa.LargeBinary(), nullable=True),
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
        op.f("ix_google_states_next_run"), "google_states", ["next_run"], unique=False
    )
    op.create_index(
        op.f("ix_google_states_owner_id"), "google_states", ["owner_id"], unique=False
    )
    for table in ("google_states", "google_reviews", "google_mail"):
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
        op.execute(f"ALTER TABLE {table} FORCE ROW LEVEL SECURITY")
        match = "owner_id = nullif(current_setting('nexus.owner_id', true), '')::uuid"
        op.execute(
            f"CREATE POLICY owner_only ON {table} USING ({match}) WITH CHECK ({match})"
        )


def downgrade() -> None:
    """Downgrade schema."""

    op.drop_index(op.f("ix_google_states_owner_id"), table_name="google_states")
    op.drop_index(op.f("ix_google_states_next_run"), table_name="google_states")
    op.drop_table("google_states")
    op.drop_index(op.f("ix_google_reviews_owner_id"), table_name="google_reviews")
    op.drop_index("ix_google_review", table_name="google_reviews")
    op.drop_table("google_reviews")
    op.drop_index("ix_google_received", table_name="google_mail")
    op.drop_index(op.f("ix_google_mail_owner_id"), table_name="google_mail")
    op.drop_table("google_mail")
