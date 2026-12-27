"""Keep login identity proofs separate from workspace OAuth grants."""

import sqlalchemy as sa
from alembic import op

revision = "0011"
down_revision = "0010"


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("role", sa.String(12), nullable=False, server_default="owner"),
    )
    op.create_check_constraint(
        "valid_account_role", "users", "role IN ('owner','viewer')"
    )
    op.create_table(
        "login_identities",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column(
            "owner_id",
            sa.Uuid(),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("provider", sa.String(24), nullable=False),
        sa.Column("fingerprint", sa.String(64), unique=True, nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.UniqueConstraint("owner_id", "provider"),
    )
    op.create_index("ix_login_identities_owner_id", "login_identities", ["owner_id"])
    op.execute("ALTER TABLE login_identities ENABLE ROW LEVEL SECURITY")
    op.execute("ALTER TABLE login_identities FORCE ROW LEVEL SECURITY")
    own = "owner_id = nullif(current_setting('nexus.owner_id', true),'')::uuid"
    op.execute(
        f"CREATE POLICY own_login ON login_identities USING ({own}) WITH CHECK ({own})"
    )
    op.execute(
        "CREATE POLICY login_lookup ON login_identities FOR SELECT USING (fingerprint=current_setting('nexus.identity', true))"
    )


def downgrade() -> None:
    op.drop_table("login_identities")
    op.drop_constraint("valid_account_role", "users", type_="check")
    op.drop_column("users", "role")
