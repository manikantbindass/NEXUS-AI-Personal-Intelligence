"""Private snapshot publication, local alerts and opt-in refresh."""

import hashlib
import json
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import timedelta
from uuid import UUID, uuid4

from fastapi import HTTPException
from sqlalchemy import delete, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app import database
from app.auth import now
from app.database import audit, set_owner
from app.membership import eligible_owners
from app.models import GitRecord as Record
from app.models import GitRepository as Repo

from . import client as github
from .client import JSON, access, failure
from .github import Reader


def owned(db: Session, owner: UUID, key: UUID, lock: bool = True) -> Repo:
    query = select(Repo).where(Repo.owner_id == owner, Repo.id == key)
    repo = db.scalar(query.with_for_update() if lock else query)
    if not repo:
        raise HTTPException(404, "Repository not found.")
    return repo


@contextmanager
def reader(db: Session, owner: UUID) -> Iterator[Reader]:
    try:
        with github.transport() as client:
            token = access(db, owner, client)["token"]
            yield Reader(client, token)
    except (ValueError, KeyError, TypeError, AttributeError, IndexError, OverflowError):
        raise failure() from None


def records(db: Session, repo: Repo, kind: str = "") -> list[Record]:
    stmt = select(Record).where(
        Record.owner_id == repo.owner_id, Record.repository == repo.id
    )
    if kind:
        stmt = stmt.where(Record.kind == kind)
    return list(db.scalars(stmt.order_by(Record.created_at.desc(), Record.key)))


def store(db: Session, repo: Repo, kind: str, data: JSON, key: str = "") -> Record:
    row = Record(
        owner_id=repo.owner_id,
        repository=repo.id,
        kind=kind,
        key=key or uuid4().hex,
        payload=json.dumps(data),
        unread=kind == "alert",
    )
    db.add(row)
    return row


def notify(db: Session, repo: Repo, key: str, message: str) -> None:
    digest = hashlib.sha256(key.encode()).hexdigest()
    if not db.scalar(
        select(Record.id).where(
            Record.owner_id == repo.owner_id,
            Record.repository == repo.id,
            Record.kind == "alert",
            Record.key == digest,
        )
    ):
        store(db, repo, "alert", {"message": message}, digest)


def publish(db: Session, repo: Repo, batch: JSON) -> None:
    from app.workflows.events import emit

    previous = records(db, repo, "snapshot")
    profile = batch["snapshot"]
    old = json.loads(previous[0].payload) if previous else {}
    if (
        previous
        and profile["commits"]
        and profile["commits"][:1] != old.get("commits", [])[:1]
    ):
        notify(
            db,
            repo,
            "commit" + profile["commits"][0]["sha"],
            "New activity on the default branch.",
        )
    if profile["gaps"]:
        notify(
            db,
            repo,
            "docs" + str(profile["gaps"]),
            "Portfolio suggestion · Check README " + ", ".join(profile["gaps"]),
        )
    for alert in profile["alerts"]:
        notify(
            db,
            repo,
            "dependency" + str(alert),
            "Dependabot · " + alert["name"] + " · " + alert["severity"],
        )
    for row in previous[4:]:
        db.delete(row)
    store(db, repo, "snapshot", profile)
    heads = {str(p["number"]): p["head"] for p in batch["pull"]}
    for row in records(db, repo, "review"):
        if heads.get(row.key) != json.loads(row.payload)["sha"]:
            db.delete(row)
    known = {row.key for row in records(db, repo, "issue")}
    db.execute(
        delete(Record).where(
            Record.owner_id == repo.owner_id,
            Record.repository == repo.id,
            Record.kind.in_(["issue", "pull", "run"]),
        )
    )
    for kind in ("issue", "pull", "run"):
        for item in batch[kind]:
            key = str(item.get("number", item.get("id")))
            store(db, repo, kind, item, key)
            if kind in ("issue", "pull"):
                emit(db, repo.owner_id, "github." + kind, str(repo.id) + ":" + key)
            if kind == "run" and item["status"] in (
                "failure",
                "timed_out",
                "startup_failure",
            ):
                emit(db, repo.owner_id, "github.failure", str(repo.id) + ":" + key)
                notify(db, repo, "failed" + key, "Failed workflow · " + item["name"])
            elif kind == "pull" and not item["draft"]:
                notify(
                    db,
                    repo,
                    "pull" + key + item["head"],
                    "Open for review · PR #" + key,
                )
            elif (
                kind == "issue"
                and key not in known
                and (previous or item["priority"] == "High")
            ):
                notify(db, repo, "issue" + key, "Issue #" + key + " · " + item["title"])
    repo.synced = now()
    repo.problem = ""
    repo.due = now() + timedelta(minutes=30) if repo.monitored else None
    audit(db, repo.owner_id, "github.synced", repo.id)


def sync(db: Session, owner: UUID, key: UUID) -> None:
    with reader(db, owner) as gh:
        repo = owned(db, owner, key)
        if repo.synced and repo.synced > now() - timedelta(seconds=30):
            raise HTTPException(429, "Wait 30 seconds before refreshing again.")
        name = gh.authorize(
            int(repo.installation), int(repo.remote), repo.selection_page
        )
        result = gh.snapshot(int(repo.remote))
        repo.name = name
        publish(db, repo, result)
        db.commit()


def refresh(db: Session, owner: UUID, key: UUID) -> None:
    try:
        sync(db, owner, key)
    except HTTPException as exc:
        db.rollback()
        set_owner(db, owner)
        repo = owned(db, owner, key)
        if (
            exc.status_code == 429
            and repo.synced
            and repo.synced > now() - timedelta(seconds=30)
        ):
            raise
        repo.problem = str(exc.detail)
        repo.due = now() + timedelta(hours=1) if repo.monitored else None
        notify(db, repo, "error" + repo.problem, "Sync failed · " + repo.problem)
        audit(db, owner, "github.sync_failed", key)
        db.commit()
        raise


def tick() -> None:
    with Session(database.engine) as db:
        owners = eligible_owners(db)
    for owner in owners:
        try:
            with Session(database.engine) as db:
                set_owner(db, owner)
                key = db.scalar(
                    select(Repo.id)
                    .where(Repo.owner_id == owner, Repo.monitored, Repo.due <= now())
                    .order_by(Repo.due)
                    .limit(1)
                )
                if key:
                    refresh(db, owner, key)
        except (HTTPException, SQLAlchemyError):
            continue
