"""Owner-scoped repository records and local handoff approvals."""

import sqlalchemy as sa
from alembic import op

revision = "0009"
down_revision = "0008"


def upgrade() -> None:
    for name in ("git_repositories", "git_records", "git_handoffs"):
        fields: list[sa.schema.SchemaItem] = []

        def column(
            key: str,
            kind: sa.types.TypeEngine | type[sa.types.TypeEngine] = sa.String,
            nullable: bool = False,
            target: list[sa.schema.SchemaItem] = fields,
        ) -> None:
            target.append(sa.Column(key, kind, nullable=nullable))

        stamp = sa.DateTime(timezone=True)
        if name == "git_repositories":
            column("selection_page", sa.Integer)
            for key in ("remote", "installation", "problem", "delivery"):
                column(key)
            for key in ("name", "phase", "blocker"):
                column(key, sa.LargeBinary)
            column("monitored", sa.Boolean)
            column("due", stamp, True)
            column("synced", stamp, True)
            fields.extend(
                [
                    sa.UniqueConstraint("owner_id", "id"),
                    sa.UniqueConstraint("owner_id", "remote"),
                ]
            )
        else:
            column("repository", sa.Uuid)
            column("payload", sa.LargeBinary)
            fields.append(
                sa.ForeignKeyConstraint(
                    ["owner_id", "repository"],
                    ["git_repositories.owner_id", "git_repositories.id"],
                    ondelete="CASCADE",
                )
            )
            if name == "git_records":
                column("kind")
                column("key")
                column("unread", sa.Boolean)
                fields.append(sa.UniqueConstraint("repository", "kind", "key"))
            else:
                column("status")
                column("expires", stamp)
                column("decided", stamp, True)
                column("report", sa.LargeBinary)
        op.create_table(
            name,
            sa.Column("id", sa.Uuid, primary_key=True),
            sa.Column(
                "owner_id",
                sa.Uuid,
                sa.ForeignKey("users.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column(
                "created_at", stamp, server_default=sa.func.now(), nullable=False
            ),
            sa.Column(
                "updated_at", stamp, server_default=sa.func.now(), nullable=False
            ),
            *fields,
        )
        op.create_index(f"ix_{name}_owner_id", name, ["owner_id"])
        op.execute(f"ALTER TABLE {name} ENABLE ROW LEVEL SECURITY")
        op.execute(f"ALTER TABLE {name} FORCE ROW LEVEL SECURITY")
        match = "owner_id = nullif(current_setting('nexus.owner_id', true), '')::uuid"
        op.execute(
            f"CREATE POLICY owner_only ON {name} USING ({match}) WITH CHECK ({match})"
        )
    op.create_index("ix_git_history", "git_handoffs", ["repository", "created_at"])


def downgrade() -> None:
    for name in ("git_handoffs", "git_records", "git_repositories"):
        op.drop_table(name)
