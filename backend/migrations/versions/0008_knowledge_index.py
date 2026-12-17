"""knowledge_index

Revision ID: 0008
Revises: 0007
Create Date: 2026-12-17 19:54:29.273388

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "0008"
down_revision: str | Sequence[str] | None = "0007"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        "knowledge_collections",
        sa.Column("name", sa.String(length=80), nullable=False),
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
        sa.UniqueConstraint("owner_id", "name"),
    )
    op.create_index(
        op.f("ix_knowledge_collections_owner_id"),
        "knowledge_collections",
        ["owner_id"],
        unique=False,
    )
    op.create_table(
        "knowledge_usage",
        sa.Column("requests", sa.Integer(), nullable=False),
        sa.Column("token_estimate", sa.Integer(), nullable=False),
        sa.Column("latency_ms", sa.Integer(), nullable=False),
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
        op.f("ix_knowledge_usage_owner_id"),
        "knowledge_usage",
        ["owner_id"],
        unique=False,
    )
    op.add_column(
        "knowledge_documents", sa.Column("collection_id", sa.Uuid(), nullable=True)
    )
    op.add_column(
        "knowledge_documents",
        sa.Column("version", sa.Integer(), server_default="0", nullable=False),
    )
    op.add_column(
        "knowledge_documents",
        sa.Column(
            "status", sa.String(length=16), server_default="FAILED", nullable=False
        ),
    )
    op.add_column(
        "knowledge_documents",
        sa.Column("kind", sa.String(length=10), server_default="", nullable=False),
    )
    op.add_column(
        "knowledge_documents",
        sa.Column("size", sa.Integer(), server_default="0", nullable=False),
    )
    op.add_column(
        "knowledge_documents", sa.Column("original", sa.LargeBinary(), nullable=True)
    )
    op.add_column(
        "knowledge_documents",
        sa.Column("indexed_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column(
        "knowledge_documents",
        sa.Column("chunks", sa.Integer(), server_default="0", nullable=False),
    )
    op.add_column(
        "knowledge_documents",
        sa.Column("problem", sa.String(), server_default="", nullable=False),
    )
    op.create_index(
        "ix_knowledge_state",
        "knowledge_documents",
        ["owner_id", "status"],
        unique=False,
    )
    op.create_unique_constraint("uq_kb_doc", "knowledge_documents", ["owner_id", "id"])
    op.create_foreign_key(
        "fk_kb_collection",
        "knowledge_documents",
        "knowledge_collections",
        ["owner_id", "collection_id"],
        ["owner_id", "id"],
    )
    op.create_table(
        "knowledge_chunks",
        sa.Column("document_id", sa.Uuid(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("ordinal", sa.Integer(), nullable=False),
        sa.Column("page", sa.Integer(), nullable=True),
        sa.Column("section", sa.LargeBinary(), nullable=False),
        sa.Column("body", sa.LargeBinary(), nullable=False),
        sa.Column("digest", sa.String(), nullable=False),
        sa.Column("model", sa.String(), nullable=False),
        sa.Column("embedding", sa.ARRAY(sa.REAL()), nullable=False),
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
            ["owner_id", "document_id"],
            ["knowledge_documents.owner_id", "knowledge_documents.id"],
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(["owner_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("document_id", "ordinal"),
    )
    op.create_index(
        "ix_chunk_reuse",
        "knowledge_chunks",
        ["owner_id", "model", "digest"],
        unique=False,
    )
    op.create_index(
        op.f("ix_knowledge_chunks_owner_id"),
        "knowledge_chunks",
        ["owner_id"],
        unique=False,
    )
    op.create_table(
        "knowledge_jobs",
        sa.Column("document_id", sa.Uuid(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("digest", sa.String(), nullable=False),
        sa.Column("filename", sa.String(), nullable=False),
        sa.Column("status", sa.String(), nullable=False),
        sa.Column("lease", sa.Uuid(), nullable=True),
        sa.Column("started", sa.DateTime(timezone=True), nullable=True),
        sa.Column("attempts", sa.Integer(), nullable=False),
        sa.Column("model", sa.String(), nullable=False),
        sa.Column("metrics", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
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
            ["owner_id", "document_id"],
            ["knowledge_documents.owner_id", "knowledge_documents.id"],
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(["owner_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("document_id", "version"),
    )
    op.create_index(
        op.f("ix_knowledge_jobs_owner_id"), "knowledge_jobs", ["owner_id"], unique=False
    )
    for table in (
        "knowledge_jobs",
        "knowledge_chunks",
        "knowledge_usage",
        "knowledge_collections",
    ):
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
        op.execute(f"ALTER TABLE {table} FORCE ROW LEVEL SECURITY")
        match = "owner_id = nullif(current_setting('nexus.owner_id', true), '')::uuid"
        op.execute(
            f"CREATE POLICY owner_only ON {table} USING ({match}) WITH CHECK ({match})"
        )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index(op.f("ix_knowledge_jobs_owner_id"), table_name="knowledge_jobs")
    op.drop_table("knowledge_jobs")
    op.drop_index(op.f("ix_knowledge_chunks_owner_id"), table_name="knowledge_chunks")
    op.drop_index("ix_chunk_reuse", table_name="knowledge_chunks")
    op.drop_table("knowledge_chunks")
    op.drop_constraint("fk_kb_collection", "knowledge_documents", type_="foreignkey")
    op.drop_constraint("uq_kb_doc", "knowledge_documents", type_="unique")
    op.drop_index("ix_knowledge_state", table_name="knowledge_documents")
    op.drop_column("knowledge_documents", "problem")
    op.drop_column("knowledge_documents", "chunks")
    op.drop_column("knowledge_documents", "indexed_at")
    op.drop_column("knowledge_documents", "original")
    op.drop_column("knowledge_documents", "size")
    op.drop_column("knowledge_documents", "kind")
    op.drop_column("knowledge_documents", "status")
    op.drop_column("knowledge_documents", "version")
    op.drop_column("knowledge_documents", "collection_id")
    op.drop_index(op.f("ix_knowledge_usage_owner_id"), table_name="knowledge_usage")
    op.drop_table("knowledge_usage")
    op.drop_index(
        op.f("ix_knowledge_collections_owner_id"), table_name="knowledge_collections"
    )
    op.drop_table("knowledge_collections")
    # ### end Alembic commands ###
