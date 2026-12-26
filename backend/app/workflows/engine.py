"""Durable workflow state machine. Only a current lease can publish a wave."""

import asyncio
import json
import time
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Any
from uuid import UUID, uuid4

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app import database
from app.auth import digest, now
from app.database import audit, set_owner
from app.models import Workflow as Flow
from app.models import WorkflowEvent as Event
from app.models import WorkflowNotice as Notice
from app.models import WorkflowRun as Run
from app.models import WorkflowVersion as Version
from app.orchestration.plan import Result

from . import agents
from .contracts import GATES, TOOLS, Definition
from .events import emit

Json = dict[str, Any]
ACTIVE = ("RUNNING", "WAITING_FOR_APPROVAL")
TERMINAL = ("COMPLETED", "CANCELLED", "FAILED")


def definition(db: Session, owner: UUID, flow: UUID, version: int) -> Definition:
    raw = db.scalars(
        select(Version.definition).where(
            Version.owner_id == owner, Version.flow == flow, Version.version == version
        )
    ).one()
    return Definition.model_validate_json(raw)


def queue(db: Session, flow: Flow, identity: str) -> Run:
    row = db.scalar(
        select(Run).where(
            Run.owner_id == flow.owner_id, Run.flow == flow.id, Run.identity == identity
        )
    )
    if row:
        return row
    spec = definition(db, flow.owner_id, flow.id, flow.version)
    state = dict(
        name=spec.name,
        steps=[
            dict(tool=n.tool, status="PENDING", attempts=0, ms=0, history=[])
            for n in spec.steps
        ],
        report="",
        approvals=[],
        restarts=0,
    )
    run = Run(
        id=uuid4(),
        owner_id=flow.owner_id,
        flow=flow.id,
        version=flow.version,
        identity=identity,
        ready=now(),
        status="RUNNING",
        checkpoint=json.dumps(state),
    )
    db.add(run)
    db.flush()
    audit(db, flow.owner_id, "workflow.queued", run.id)
    return run


def notice(
    db: Session,
    run: Run,
    key: str,
    category: str,
    message: str,
    agent: str = "coordinator",
) -> None:
    db.execute(
        insert(Notice)
        .values(
            owner_id=run.owner_id,
            run=run.id,
            key=key,
            category=category,
            priority="high" if category in ("approval", "failure") else "normal",
            agent=agent,
            message=message[:320],
        )
        .on_conflict_do_nothing()
    )


def report(state: Json, indices: list[int] | None = None) -> str:
    sections = []
    for i, s in enumerate(state["steps"]):
        if indices is not None and i not in indices:
            continue
        if s["tool"] in ("condition", "notify", "approval", "archive", "task"):
            continue
        result = s.get("result")
        if not result:
            continue
        lines = [TOOLS[s["tool"]], result["summary"]]
        lines.extend(
            "• "
            + r["label"]
            + (" · " + r["published"] if r.get("published") else "")
            + (" · " + r["url"] if r["url"] else "")
            for r in result["sources"]
        )
        sections.append("\n".join(lines))
    return "\n\n".join(sections) or "No matching report evidence."


def finish(db: Session, run: Run, state: Json, status: str, reason: str = "") -> None:
    from app.operations import signal

    signal("workflow", status == "FAILED")
    run.status = status
    run.lease = None
    run.finished = now()
    state["reason"] = reason
    if status == "COMPLETED":
        state["report"] = report(state)
        spec = definition(db, run.owner_id, run.flow, run.version)
        if spec.alerts:
            contributors = list(
                dict.fromkeys(
                    n.tool.split(".")[0]
                    for n, s in zip(spec.steps, state["steps"], strict=True)
                    if "." in n.tool and s["status"] == "COMPLETED"
                )
            )
            notice(
                db,
                run,
                "report",
                "report",
                spec.name + " · report ready",
                ", ".join(contributors) or "coordinator",
            )
        ids = [
            s["record_id"]
            for step in state["steps"]
            if step["tool"] == "career.list"
            for s in step.get("result", {}).get("sources", [])
        ]
        if ids:
            flow = db.scalars(
                select(Flow)
                .where(Flow.owner_id == run.owner_id, Flow.id == run.flow)
                .with_for_update()
            ).one()
            flow.reported = list(dict.fromkeys(flow.reported + ids))[-1000:]
    else:
        for step in state["steps"]:
            if step["status"] in (
                "PENDING",
                "RUNNING",
                "RETRY",
                "WAITING_FOR_APPROVAL",
            ):
                step["status"] = "CANCELLED" if status == "CANCELLED" else "BLOCKED"
        if status == "FAILED":
            failed = next(
                (s["tool"] for s in state["steps"] if s["status"] == "FAILED"),
                "coordinator",
            )
            notice(
                db,
                run,
                "failure",
                "failure",
                state["name"] + " · " + reason,
                failed.split(".")[0],
            )
            if not run.identity.startswith("event:"):
                emit(db, run.owner_id, "workflow.failed", str(run.id))
    audit(db, run.owner_id, "workflow." + status.lower(), run.id)
    run.checkpoint = json.dumps(state)


def schedule(db: Session, owner: UUID, stamp: datetime) -> None:
    for flow in db.scalars(
        select(Flow)
        .where(Flow.owner_id == owner, Flow.status == "ACTIVE", Flow.due <= stamp)
        .order_by(Flow.due)
        .limit(20)
        .with_for_update(skip_locked=True)
    ):
        spec = definition(db, owner, flow.id, flow.version)
        assert flow.due
        queue(db, flow, "schedule:" + flow.due.isoformat())
        flow.due = spec.schedule.next_after(stamp)
    events = list(
        db.scalars(
            select(Event)
            .where(
                Event.owner_id == owner, Event.status == "pending", Event.ready <= stamp
            )
            .order_by(Event.created_at)
            .limit(40)
            .with_for_update(skip_locked=True)
        )
    )
    for event in events:
        event.attempts += 1
        try:
            with db.begin_nested():
                flows = list(
                    db.scalars(
                        select(Flow)
                        .where(
                            Flow.owner_id == owner,
                            Flow.status == "ACTIVE",
                            Flow.event == event.kind,
                            Flow.activated <= event.created_at,
                        )
                        .order_by(Flow.id)
                        .with_for_update()
                    )
                )
                for target in flows:
                    queue(db, target, "event:" + str(event.id))
                event.status = "delivered" if flows else "ignored"
                event.deliveries = len(flows)
        except (ValueError, SQLAlchemyError):
            event.ready = stamp + timedelta(seconds=5 * 2**event.attempts)
            if event.attempts >= 4:
                event.status = "dead"
                audit(db, owner, "workflow.event_failed", event.id)
    for run in db.scalars(
        select(Run)
        .where(
            Run.owner_id == owner,
            Run.status == "WAITING_FOR_APPROVAL",
            Run.ready <= stamp,
        )
        .with_for_update(skip_locked=True)
    ):
        state = json.loads(run.checkpoint)
        state["approvals"][-1]["status"] = "expired"
        finish(db, run, state, "CANCELLED", "Approval expired.")


@dataclass
class Wave:
    owner: UUID
    key: UUID
    lease: UUID
    spec: Definition
    state: Json
    indices: list[int]
    seen: list[str]


def backoff(step: Json, retries: int, reason: str) -> None:
    step["history"].append({"at": now().isoformat(), "error": reason})
    attempts = step["attempts"] - step.get("baseline", 0)
    step["status"] = "RETRY" if attempts <= retries else "FAILED"
    step["retry_at"] = (now() + timedelta(seconds=5 * 2 ** (attempts - 1))).isoformat()


def claim(db: Session, owner: UUID) -> Wave | None:
    stamp = now()
    run = db.scalar(
        select(Run)
        .where(Run.owner_id == owner, Run.status == "RUNNING", Run.ready <= stamp)
        .order_by(Run.ready, Run.created_at)
        .with_for_update(skip_locked=True)
        .limit(1)
    )
    if not run:
        return None
    flow = db.scalars(
        select(Flow)
        .where(Flow.owner_id == owner, Flow.id == run.flow)
        .with_for_update()
    ).one()
    # Serialize separate occurrences of this workflow, including pending human gates.
    earlier = db.scalar(
        select(Run.id)
        .where(Run.owner_id == owner, Run.flow == run.flow, Run.status.in_(ACTIVE))
        .order_by(Run.created_at, Run.id)
        .limit(1)
    )
    if earlier != run.id:
        run.ready = stamp + timedelta(seconds=10)
        return None
    spec = definition(db, owner, run.flow, run.version)
    state = json.loads(run.checkpoint)
    steps = state["steps"]
    if run.lease:
        state["restarts"] += 1
        for i, s in enumerate(steps):
            if s["status"] == "RUNNING":
                backoff(s, spec.steps[i].retries, "Worker lease expired")
        run.lease = None
    if any(s["status"] == "FAILED" for s in steps):
        finish(db, run, state, "FAILED", "Step retry limit reached.")
        return None
    run.started = run.started or stamp
    indices: list[int] = []
    for i, node in enumerate(spec.steps):
        s = steps[i]
        if s["status"] == "RETRY" and datetime.fromisoformat(s["retry_at"]) > stamp:
            continue
        if s["status"] not in ("PENDING", "RETRY"):
            continue
        parents = [steps[p] for p in node.after]
        if any(p["status"] == "SKIPPED" for p in parents):
            s["status"] = "SKIPPED"
            continue
        if not all(p["status"] == "COMPLETED" for p in parents):
            continue
        if node.tool == "condition" and not any(
            p.get("result", {}).get("sources") for p in parents
        ):
            s["status"] = "SKIPPED"
            continue
        if node.tool in GATES:
            if indices:
                continue
            run.status = s["status"] = "WAITING_FOR_APPROVAL"
            run.ready = stamp + timedelta(minutes=30)
            payload = (
                report(state, node.after)
                if node.tool == "archive"
                else node.prompt.strip() or "Continue this workflow"
            )
            proposal = dict(
                step=i,
                action=TOOLS[node.tool],
                reason=spec.description or spec.name,
                agent="coordinator",
                risk="local write" if node.tool != "approval" else "review",
                change=payload,
                filename=f"Workflow-{run.id}-{i}.txt" if node.tool == "archive" else "",
                expires=run.ready.isoformat(),
                version=run.version,
                run=str(run.id),
            )
            fingerprint = digest(json.dumps(proposal, sort_keys=True))
            state["approvals"].append(
                {**proposal, "fingerprint": fingerprint, "status": "pending"}
            )
            run.checkpoint = json.dumps(state)
            audit(db, owner, "workflow.approval_requested", run.id)
            notice(
                db,
                run,
                "approval:" + fingerprint,
                "approval",
                spec.name + " · " + TOOLS[node.tool],
            )
            if not run.identity.startswith("event:"):
                emit(db, owner, "approval.requested", fingerprint)
            return None
        s["status"] = "RUNNING"
        s["attempts"] += 1
        s["started"] = stamp.isoformat()
        indices.append(i)
        if len(indices) >= spec.parallel:
            break
    run.checkpoint = json.dumps(state)
    if not indices:
        waits = [
            datetime.fromisoformat(s["retry_at"])
            for s in steps
            if s["status"] == "RETRY"
        ]
        if waits:
            run.ready = min(waits)
        elif all(s["status"] in ("COMPLETED", "SKIPPED") for s in steps):
            finish(db, run, state, "COMPLETED")
        else:
            finish(db, run, state, "FAILED", "No eligible step.")
        return None
    run.lease = uuid4()
    run.ready = stamp + timedelta(
        seconds=15 + max(spec.steps[i].timeout for i in indices)
    )
    return Wave(owner, run.id, run.lease, spec, state, indices, flow.reported)


async def perform(w: Wave, i: int) -> tuple[agents.Output | None, str, int]:
    node = w.spec.steps[i]
    steps = w.state["steps"]
    prior = {
        steps[d]["tool"]: Result.model_validate(steps[d]["result"])
        for d in node.after
        if node.tool == "career.rank" and steps[d]["tool"] == "career.list"
    }
    start = time.monotonic()
    result = None
    reason = ""
    try:
        result = await asyncio.wait_for(
            asyncio.to_thread(
                agents.execute,
                w.owner,
                node,
                prior,
                w.seen if node.tool == "career.list" else [],
                w.spec.schedule.timezone,
            ),
            node.timeout,
        )
    except TimeoutError:
        reason = "Step timed out"
    except PermissionError:
        reason = "Agent disabled or access denied"
    except Exception:
        reason = "Agent or data source failed"
    return result, reason, round((time.monotonic() - start) * 1000)


def publish(w: Wave, outputs: list[tuple[agents.Output | None, str, int]]) -> None:
    with Session(database.engine) as db, db.begin():
        set_owner(db, w.owner)
        run = db.scalar(
            select(Run)
            .where(
                Run.owner_id == w.owner,
                Run.id == w.key,
                Run.lease == w.lease,
                Run.status == "RUNNING",
                Run.ready > now(),
            )
            .with_for_update()
        )
        if not run:
            return
        state = json.loads(run.checkpoint)
        for i, (out, reason, ms) in zip(w.indices, outputs, strict=True):
            step = state["steps"][i]
            step["ms"] += ms
            step["ended"] = now().isoformat()
            if out and out.boards:
                try:
                    with db.begin_nested():
                        agents.commit_boards(db, w.owner, out)
                except Exception:
                    reason = "Board publication failed"
                    out = None
            if out is None:
                audit(db, w.owner, "agent." + step["tool"] + ".failed", run.id)
                backoff(step, w.spec.steps[i].retries, reason)
                continue
            audit(db, w.owner, "agent." + step["tool"] + ".completed", run.id)
            step.update(
                status="COMPLETED",
                available=out.available,
                result=out.result.model_dump(mode="json"),
            )
            if step["tool"] == "notify" and w.spec.alerts and w.spec.steps[i].prompt:
                notice(db, run, f"step:{i}", "update", w.spec.steps[i].prompt)
        run.ready = now()
        run.lease = None
        run.checkpoint = json.dumps(state)
        if any(s["status"] == "FAILED" for s in state["steps"]):
            finish(db, run, state, "FAILED", "Step retry limit reached.")
        elif all(s["status"] in ("COMPLETED", "SKIPPED") for s in state["steps"]):
            finish(db, run, state, "COMPLETED")
