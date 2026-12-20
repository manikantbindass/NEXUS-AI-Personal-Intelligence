from collections.abc import Iterator
from typing import Annotated
from uuid import UUID

from fastapi import Depends
from sqlalchemy import create_engine, insert, text
from sqlalchemy.orm import Session

from app.config import DATABASE, HOSTED, POOL_SIZE
from app.models import AuditLog

engine = create_engine(
    DATABASE,
    pool_pre_ping=True,
    hide_parameters=True,
    pool_size=POOL_SIZE,
    max_overflow=4,
    pool_timeout=5,
    pool_recycle=900,
    connect_args={
        "connect_timeout": 5,
        **(
            {
                "options": "-c statement_timeout=25000 -c lock_timeout=5000 -c idle_in_transaction_session_timeout=90000"
            }
            if HOSTED
            else {}
        ),
    },
)


def session() -> Iterator[Session]:
    with Session(engine, expire_on_commit=False) as db:
        yield db


DB = Annotated[Session, Depends(session)]


def set_owner(db: Session, owner: UUID) -> None:
    # Transaction-local so pooled connections cannot inherit another identity.
    db.execute(
        text("SELECT set_config('nexus.owner_id', :owner, true)"), {"owner": str(owner)}
    )


def audit(
    db: Session, owner: UUID | None, event: str, target: UUID | None = None
) -> None:
    if (
        owner
        and target
        and event
        in (
            "approval.requested",
            "google.send.prepared",
            "google.create.prepared",
            "github.handoff_prepared",
        )
    ):
        from app.workflows.events import emit

        emit(db, owner, "approval.requested", str(target))
    db.execute(
        insert(AuditLog).inline().values(owner_id=owner, event=event, target_id=target)
    )
