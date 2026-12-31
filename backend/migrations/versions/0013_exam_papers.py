"""Keep optional encrypted practice papers with owner-scoped study entries."""

import sqlalchemy as sa
from alembic import op

revision = "0013"
down_revision = "0012"


def upgrade() -> None:
    op.add_column("study_entries", sa.Column("test_time", sa.String(5)))
    op.add_column("study_entries", sa.Column("exam_paper", sa.LargeBinary()))


def downgrade() -> None:
    op.drop_column("study_entries", "exam_paper")
    op.drop_column("study_entries", "test_time")
