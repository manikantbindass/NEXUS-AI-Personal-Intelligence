"""Owner-only authoring, monitoring and decision endpoints."""

import json
from typing import Annotated, Literal
from uuid import UUID, uuid4

from fastapi import APIRouter, HTTPException, Query
from pydantic import EmailStr, Field
from sqlalchemy import func, select

from app.auth import Active, digest, now
from app.database import DB, audit
from app.google import reviews
from app.knowledge.api import enqueue
from app.models import (
    KnowledgeChunk,
    KnowledgeDocument,
    Task,
    User,
    WorkflowVersion,
)
from app.models import Workflow as Flow
from app.models import WorkflowEvent as Event
from app.models import WorkflowNotice as Notice
from app.models import WorkflowRun as Run
from app.schemas import Input

from . import engine
from .contracts import EVENTS, TOOLS, Definition, templates
from .engine import Json

router = APIRouter(prefix="/v1/workflows", tags=["Workflows"])
Page = Annotated[int, Query(ge=0, le=1000000)]
SIZE = 15


class Switch(Input):
    version: int
    status: Literal["DRAFT", "ACTIVE", "PAUSED"]


class Launch(Input):
    version: int
    request_id: UUID


class Email(Input):
    recipient: EmailStr


class Read(Input):
    unread: bool = Field(strict=True)


def lock_flow(db: DB, owner: UUID, key: UUID, version: int) -> Flow:
    row = db.scalar(
        select(Flow).where(Flow.id == key, Flow.owner_id == owner).with_for_update()
    )
    if not row:
        raise HTTPException(404, "Unknown workflow.")
    if row.version != version:
        raise HTTPException(409, "Workflow changed. Refresh before continuing.")
    return row


def get_run(db: DB, owner: UUID, key: UUID, lock: bool = True) -> Run:
    stmt = select(Run).where(Run.id == key, Run.owner_id == owner)
    row = db.scalar(stmt.with_for_update() if lock else stmt)
    if not row:
        raise HTTPException(404, "Unknown execution.")
    return row


def save(db: DB, row: Flow, spec: Definition) -> Json:
    row.status = "DRAFT"
    row.activated = row.due = None
    row.event = spec.schedule.event if spec.schedule.kind == "event" else ""
    db.flush()
    db.add(
        WorkflowVersion(
            owner_id=row.owner_id,
            flow=row.id,
            version=row.version,
            definition=spec.model_dump_json(),
        )
    )
    audit(db, row.owner_id, "workflow.saved", row.id)
    db.commit()
    return dict(id=row.id, version=row.version)


@router.post("", status_code=201)
def create(spec: Definition, db: DB, active: Active) -> Json:
    owner = active.owner_id
    db.scalar(select(User.id).where(User.id == owner).with_for_update())
    if (
        db.scalar(select(func.count(Flow.id)).where(Flow.owner_id == owner)) or 0
    ) >= 50:
        raise HTTPException(
            409, "Limit of 50 definitions reached. Edit an existing workflow."
        )
    row = Flow(id=uuid4(), owner_id=owner, version=1)
    db.add(row)
    return save(db, row, spec)


@router.put("/{key}")
def edit(key: UUID, version: int, spec: Definition, db: DB, active: Active) -> Json:
    row = lock_flow(db, active.owner_id, key, version)
    row.version += 1
    return save(db, row, spec)


@router.post("/{key}/state")
def switch(key: UUID, data: Switch, db: DB, active: Active) -> Json:
    row = lock_flow(db, active.owner_id, key, data.version)
    if row.status != data.status:
        row.status = data.status
        row.activated = now() if data.status == "ACTIVE" else None
        row.due = (
            engine.definition(db, row.owner_id, key, row.version).schedule.next_after(
                row.activated
            )
            if row.activated
            else None
        )
        audit(db, row.owner_id, "workflow." + row.status.lower(), key)
        db.commit()
    return dict(status=row.status, due=row.due)


@router.post("/{key}/run")
def launch(key: UUID, data: Launch, db: DB, active: Active) -> Json:
    row = lock_flow(db, active.owner_id, key, data.version)
    if row.status != "ACTIVE":
        raise HTTPException(409, "Activate this workflow first.")
    run = engine.queue(db, row, "manual:" + str(data.request_id))
    db.commit()
    return dict(id=run.id)


def summary(row: Run, state: Json) -> Json:
    end = row.finished or now()
    return dict(
        id=row.id,
        flow=row.flow,
        version=row.version,
        status=row.status,
        name=state["name"],
        created=row.created_at,
        started=row.started,
        finished=row.finished,
        trigger=row.identity.split(":")[0],
        duration=round((end - row.started).total_seconds(), 1) if row.started else None,
        reason=state.get("reason", ""),
        retries=sum(max(0, s["attempts"] - 1) for s in state["steps"]),
    )


@router.get("")
def dashboard(
    db: DB, active: Active, page: Page = 0, notices: Page = 0, events: Page = 0
) -> Json:
    owner = active.owner_id
    flows = [
        dict(
            id=f.id,
            version=f.version,
            status=f.status,
            due=f.due,
            spec=json.loads(spec),
        )
        for f, spec in db.execute(
            select(Flow, WorkflowVersion.definition)
            .join(WorkflowVersion)
            .where(Flow.owner_id == owner, WorkflowVersion.version == Flow.version)
            .order_by(Flow.due.asc().nullslast(), Flow.updated_at.desc())
        )
    ]
    counts = {
        k: v
        for k, v in db.execute(
            select(Run.status, func.count())
            .where(Run.owner_id == owner)
            .group_by(Run.status)
        )
    }
    runs = []
    stats: dict[str, dict[str, int]] = {}
    for r in db.scalars(
        select(Run)
        .where(Run.owner_id == owner)
        .order_by(Run.created_at.desc(), Run.id)
        .offset(page * SIZE)
        .limit(SIZE)
    ):
        state = json.loads(r.checkpoint)
        runs.append(summary(r, state))
        for s in state["steps"]:
            if not s["attempts"]:
                continue
            group = stats.setdefault(
                s["tool"].split(".")[0], dict(attempts=0, errors=0, ms=0)
            )
            group["attempts"] += s["attempts"]
            group["errors"] += len(s["history"])
            group["ms"] += s["ms"]
    alerts = [
        dict(
            id=n.id,
            run=n.run,
            created=n.created_at,
            message=n.message,
            priority=n.priority,
            agent=n.agent,
            category=n.category,
            unread=n.unread,
        )
        for n in db.scalars(
            select(Notice)
            .where(Notice.owner_id == owner)
            .order_by(Notice.created_at.desc(), Notice.id)
            .offset(notices * SIZE)
            .limit(SIZE)
        )
    ]
    history = [
        dict(
            id=e.id,
            kind=e.kind,
            created=e.created_at,
            status=e.status,
            attempts=e.attempts,
            deliveries=e.deliveries,
        )
        for e in db.scalars(
            select(Event)
            .where(Event.owner_id == owner)
            .order_by(Event.created_at.desc(), Event.id)
            .offset(events * SIZE)
            .limit(SIZE)
        )
    ]
    return dict(
        flows=flows,
        runs=runs,
        counts=counts,
        agents=stats,
        notices=alerts,
        history=history,
        tools=TOOLS,
        events=EVENTS,
        templates=templates(),
        size=SIZE,
    )


@router.get("/runs/{key}")
def detail(key: UUID, db: DB, active: Active) -> Json:
    owner = active.owner_id
    row = get_run(db, owner, key, False)
    state = json.loads(row.checkpoint)
    for step in state["steps"]:
        for ref in step.get("result", {}).get("sources", []):
            if not ref["document_id"]:
                continue
            title = db.scalar(
                select(KnowledgeDocument.filename)
                .join(KnowledgeChunk)
                .where(
                    KnowledgeDocument.owner_id == owner,
                    KnowledgeDocument.id == UUID(ref["document_id"]),
                    KnowledgeDocument.status == "INDEXED",
                    KnowledgeChunk.version == KnowledgeDocument.version,
                    KnowledgeChunk.id == UUID(ref["record_id"]),
                )
            )
            ref["label"] = title or "Passage no longer available"
            if not title:
                ref["document_id"] = None
    return {
        **summary(row, state),
        **state,
        "spec": engine.definition(db, owner, row.flow, row.version),
    }


@router.post("/runs/{key}/cancel")
def cancel(key: UUID, db: DB, active: Active) -> Json:
    row = get_run(db, active.owner_id, key)
    if row.status not in engine.ACTIVE:
        raise HTTPException(409, "Execution already finished.")
    state = json.loads(row.checkpoint)
    if row.status == "WAITING_FOR_APPROVAL":
        state["approvals"][-1]["status"] = "cancelled"
    engine.finish(db, row, state, "CANCELLED", "Cancelled by owner.")
    db.commit()
    return dict(status=row.status)


@router.post("/runs/{key}/retry")
def retry(key: UUID, db: DB, active: Active) -> Json:
    row = get_run(db, active.owner_id, key)
    if row.status != "FAILED":
        raise HTTPException(409, "Only failed executions can resume.")
    flow = lock_flow(db, row.owner_id, row.flow, row.version)
    if flow.status != "ACTIVE":
        raise HTTPException(409, "Activate this workflow first.")
    if db.scalar(
        select(Run.id).where(
            Run.owner_id == row.owner_id,
            Run.flow == row.flow,
            Run.status.in_(engine.ACTIVE),
        )
    ):
        raise HTTPException(
            409, "Wait for the current execution to finish before retrying."
        )
    state = json.loads(row.checkpoint)
    state.setdefault("retries_manual", []).append(
        dict(reason=state.pop("reason", ""), at=now().isoformat())
    )
    for step in state["steps"]:
        if step["status"] in ("FAILED", "BLOCKED"):
            step.update(status="PENDING", baseline=step["attempts"])
    row.status = "RUNNING"
    row.ready = now()
    row.finished = None
    row.checkpoint = json.dumps(state)
    audit(db, row.owner_id, "workflow.retry", key)
    db.commit()
    return dict(status=row.status)


@router.get("/approvals")
def approvals(db: DB, active: Active) -> list[Json]:
    return [
        json.loads(raw)["approvals"][-1]
        for raw in db.scalars(
            select(Run.checkpoint)
            .where(
                Run.owner_id == active.owner_id,
                Run.status == "WAITING_FOR_APPROVAL",
                Run.ready > now(),
            )
            .order_by(Run.ready)
        )
    ]


@router.post("/runs/{key}/decision")
def decide(key: UUID, data: reviews.Decision, db: DB, active: Active) -> Json:
    owner = active.owner_id
    row = get_run(db, owner, key)
    if row.status != "WAITING_FOR_APPROVAL":
        raise HTTPException(409, "No pending decision.")
    state = json.loads(row.checkpoint)
    proposal = state["approvals"][-1]
    payload = {k: v for k, v in proposal.items() if k not in ("fingerprint", "status")}
    if (
        proposal["status"] != "pending"
        or proposal["run"] != str(key)
        or proposal["version"] != row.version
        or proposal["fingerprint"] != data.fingerprint
        or digest(json.dumps(payload, sort_keys=True)) != data.fingerprint
    ):
        raise HTTPException(409, "Review changed.")
    if row.ready <= now():
        proposal["status"] = "expired"
        engine.finish(db, row, state, "CANCELLED", "Approval expired.")
        db.commit()
        raise HTTPException(409, "Approval expired.")
    if data.decision == "reject":
        proposal["status"] = "rejected"
        audit(db, owner, "workflow.rejected", key)
        engine.finish(db, row, state, "CANCELLED", "Rejected by owner.")
    else:
        step = state["steps"][proposal["step"]]
        proposal["status"] = "approved"
        step.update(status="COMPLETED", ended=now().isoformat())
        row.ready = now()
        row.status = "RUNNING"
        row.checkpoint = json.dumps(state)
        audit(db, owner, "workflow.approved", key)
        if step["tool"] == "task":
            task = Task(owner_id=owner, title=proposal["change"])
            db.add(task)
            db.flush()
            audit(db, owner, "task.created", task.id)
        elif step["tool"] == "archive":
            enqueue(
                db,
                owner,
                proposal["filename"],
                "txt",
                proposal["change"].encode(),
                None,
                None,
            )
        elif step["tool"] != "approval":
            raise HTTPException(409, "Unrecognized action.")
    db.commit()
    return dict(status=row.status)


@router.post("/runs/{key}/email")
def email(key: UUID, data: Email, db: DB, active: Active) -> Json:
    row = get_run(db, active.owner_id, key)
    state = json.loads(row.checkpoint)
    if row.status != "COMPLETED" or state.get("email_requested"):
        raise HTTPException(409, "Only one email review per completed report.")
    try:
        mail = reviews.Send(
            action="send",
            recipient=data.recipient,
            subject="NEXUS · " + " ".join(state["name"].split()),
            body=state["report"][:3500],
        )
    except ValueError:
        raise HTTPException(422, "Check the recipient and workflow name.") from None
    state["email_requested"] = True
    row.checkpoint = json.dumps(state)
    return reviews.prepare(mail, db, active)


@router.post("/notices/{key}")
def read(key: UUID, data: Read, db: DB, active: Active) -> Json:
    item = db.scalar(
        select(Notice).where(Notice.id == key, Notice.owner_id == active.owner_id)
    )
    if not item:
        raise HTTPException(404, "Unknown notification.")
    item.unread = data.unread
    db.commit()
    return dict(unread=item.unread)


@router.post("/events/{key}/retry")
def redeliver(key: UUID, db: DB, active: Active) -> Json:
    event = db.scalar(
        select(Event)
        .where(Event.id == key, Event.owner_id == active.owner_id)
        .with_for_update()
    )
    if not event or event.status != "dead":
        raise HTTPException(409, "No failed event.")
    event.ready = now()
    event.status = "pending"
    event.attempts = 0
    audit(db, active.owner_id, "workflow.event_retry", key)
    db.commit()
    return dict(status=event.status)
