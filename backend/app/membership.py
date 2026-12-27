"""Private, encrypted Razorpay account state, isolated by the integrations RLS policy."""

from datetime import UTC, datetime, timedelta
from typing import Literal
from uuid import UUID

from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import set_owner
from app.models import Integration, User

Plan = Literal["monthly", "quarterly", "annual"]
PROVIDER = "razorpay.membership"


class Membership(BaseModel):
    trial_end: datetime
    paid_until: datetime | None = None
    plan: Plan | None = None
    subscription: str | None = None
    link: str | None = None
    upfront_until: int | None = None
    stopped: bool = False
    last_payment: str | None = None

    def end(self) -> datetime:
        return max(self.trial_end, self.paid_until or self.trial_end)


def enroll(db: Session, owner: UUID, start: datetime) -> None:
    state = Membership(trial_end=start + timedelta(days=7))
    db.add(
        Integration(
            owner_id=owner, provider=PROVIDER, credential=state.model_dump_json()
        )
    )


def read(
    db: Session, owner: UUID, *, lock: bool = False
) -> tuple[Integration, Membership] | None:
    stmt = select(Integration).where(
        Integration.owner_id == owner, Integration.provider == PROVIDER
    )
    if lock:
        stmt = stmt.with_for_update().execution_options(populate_existing=True)
    row = db.scalar(stmt)
    return (row, Membership.model_validate_json(row.credential)) if row else None


def allowed(db: Session, owner: UUID) -> bool:
    record = read(db, owner)
    return not record or record[1].end() > datetime.now(UTC)


def eligible_owners(db: Session) -> list[UUID]:
    """Background scans use the same access boundary as interactive requests."""
    users = db.execute(
        select(User.id, User.access_expires_at).where(User.role == "owner")
    ).all()
    result = []
    for owner, deadline in users:
        set_owner(db, owner)
        if (not deadline or deadline > datetime.now(UTC)) and allowed(db, owner):
            result.append(owner)
    set_owner(db, UUID(int=0))
    return result


def has_private_owner(db: Session) -> bool:
    # Public registrations cannot consume the operator's first-owner invitation.
    for owner in list(db.scalars(select(User.id).where(User.role == "owner"))):
        set_owner(db, owner)
        if read(db, owner) is None:
            return True
    return False
