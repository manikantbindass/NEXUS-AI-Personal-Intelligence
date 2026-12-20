"""Only trusted local producers can queue events. No provider payloads enter plans."""

from hashlib import sha256
from uuid import UUID

from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.auth import now
from app.models import WorkflowEvent

from .contracts import EVENTS


def emit(db: Session, owner: UUID, kind: str, key: str) -> None:
    if kind not in EVENTS:
        raise ValueError("Unknown event")
    db.execute(
        insert(WorkflowEvent)
        .values(
            owner_id=owner,
            kind=kind,
            fingerprint=sha256(key.encode()).hexdigest(),
            ready=now(),
            status="pending",
        )
        .on_conflict_do_nothing()
    )
