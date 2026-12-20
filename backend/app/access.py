"""Owner restrictions can narrow the server registry, never expand it."""

from datetime import timedelta
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.auth import now
from app.models import AuditLog, UserProfile


def preferences(db: Session, owner: UUID) -> dict[str, object]:
    return db.scalars(
        select(UserProfile.preferences).where(UserProfile.owner_id == owner)
    ).one()


def disabled(db: Session, owner: UUID) -> set[str]:
    keys = preferences(db, owner).get("disabled_agents", [])
    return set(keys) if isinstance(keys, list) else set()


def model_requests(db: Session, owner: UUID) -> int:
    return (
        db.scalar(
            select(func.count(AuditLog.id)).where(
                AuditLog.owner_id == owner,
                AuditLog.event == "model.requested",
                AuditLog.created_at > now() - timedelta(days=1),
            )
        )
        or 0
    )
