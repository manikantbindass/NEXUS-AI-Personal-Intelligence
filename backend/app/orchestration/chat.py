"""Owner-scoped conversations, durable plans and polling endpoints."""

import re
from datetime import datetime, timedelta
from typing import Annotated
from uuid import UUID, uuid4

from fastapi import APIRouter, BackgroundTasks, HTTPException, Query
from pydantic import Field, StringConstraints
from sqlalchemy import func, select

from app.auth import Active, now
from app.database import DB, audit
from app.google.api import registry
from app.models import Agent, ChatRun, Conversation, Message, User
from app.schemas import ApprovalView, Input, Output
from app.workspace import approval_view, missing, owned_approval

from . import execution, provider
from .plan import TOOLS, AgentKey, Capability, Result, Step, TaskInput, Trace, plan

router = APIRouter(prefix="/v1/chat", tags=["Orchestrator"])


class Send(Input):
    instruction: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=3000)
    ]
    request_id: UUID
    conversation_id: UUID | None = None
    agent: AgentKey | None = None
    use_model: bool = Field(default=False, strict=True)


class Thread(Output):
    id: UUID
    title: str
    updated_at: datetime


class RunView(Output):
    id: UUID
    conversation_id: UUID
    status: str
    instruction: str
    created_at: datetime
    trace: Trace
    approval: ApprovalView | None = None


class Catalog(Output):
    tools: dict[str, Capability]
    input_schema: dict[str, object]
    output_schema: dict[str, object]
    provider: str | None
    model: str | None


@router.get("/agents")
def catalog(db: DB, active: Active) -> Catalog:
    enabled = {a.key for a in registry(db, active.owner_id) if a.enabled}
    from app.access import preferences

    model = (
        provider.configured()
        if preferences(db, active.owner_id).get("allow_model", True)
        else None
    )
    return Catalog(
        tools={
            key: spec.model_copy(
                update={
                    "available": spec.available
                    and spec.agent in enabled
                    and (spec.permission != "own:calendar" or "email" in enabled)
                }
            )
            for key, spec in TOOLS.items()
        },
        input_schema=TaskInput.model_json_schema(),
        output_schema=Result.model_json_schema(),
        provider=model.name if model else None,
        model=model.model if model else None,
    )


def thread(db: DB, owner: UUID, thread_id: UUID) -> Conversation:
    item = db.scalar(
        select(Conversation).where(
            Conversation.owner_id == owner, Conversation.id == thread_id
        )
    )
    if not item:
        raise missing()
    return item


def lookup(db: DB, owner: UUID, run_id: UUID, lock: bool = False) -> ChatRun:
    query = select(ChatRun).where(ChatRun.owner_id == owner, ChatRun.id == run_id)
    item = db.scalar(query.with_for_update() if lock else query)
    if not item:
        raise missing()
    return item


def resolve_knowledge(db: DB, owner: UUID, item: ChatRun, prompt: str) -> Trace:
    from app.knowledge.retrieval import scoped_prompt, span
    from app.models import KnowledgeChunk as Chunk
    from app.models import KnowledgeDocument as Doc

    trace = execution.load_trace(item)
    for step in trace.steps:
        if step.tool == "developer.review" and step.result:
            from app.developer.service import records
            from app.models import GitRepository

            result = step.result
            summary = []
            for source in list(result.sources):
                if source.label != "Selected repository":
                    continue
                repo = db.scalar(
                    select(GitRepository).where(
                        GitRepository.owner_id == owner,
                        GitRepository.id == source.record_id,
                    )
                )
                if not repo:
                    result.sources.remove(source)
                    continue
                source.label = repo.name
                source.url = "https://github.com/" + repo.name
                snaps = records(db, repo, "snapshot")
                if not snaps:
                    summary.append(repo.name + " · Sync required")
                    continue
                import json

                info = json.loads(snaps[0].payload)
                runs = records(db, repo, "run")
                failed = sum(json.loads(r.payload)["status"] == "failure" for r in runs)
                summary.append(
                    f"{repo.name} · {repo.phase} · {len(records(db, repo, 'pull'))} PRs, {len(records(db, repo, 'issue'))} issues, {failed} recent failures. Next · {repo.blocker or info['roadmap'][0]}"
                )
            if result.summary.startswith("Selected GitHub snapshots"):
                previous = result.summary
                result.summary = previous.replace(
                    "Selected GitHub snapshots",
                    "Current saved GitHub evidence\n" + "\n".join(summary)
                    if summary
                    else "Repository no longer selected.",
                )
                trace.answer = trace.answer.replace(previous, result.summary, 1)
        if (
            step.tool != "research.knowledge"
            or not step.result
            or not step.result.sources
        ):
            continue
        result = step.result
        previous = result.summary
        refs = {e.record_id: e for e in result.sources}
        pairs = db.execute(
            select(Doc, Chunk)
            .join(Chunk, Doc.id == Chunk.document_id)
            .where(
                Doc.owner_id == owner,
                Chunk.owner_id == owner,
                Chunk.id.in_(refs),
                Doc.status == "INDEXED",
                Doc.version == Chunk.version,
            )
        )
        valid = {c.id: (d, c) for d, c in pairs}
        result.sources = []
        lines: list[str] = []
        for key, ref in refs.items():
            if key not in valid:
                continue
            doc, chunk = valid[key]
            best, _ = span(chunk.body, scoped_prompt(prompt)[0])
            if not best:
                continue
            ref.label = " · ".join(
                x
                for x in (
                    doc.filename,
                    f"v{doc.version}",
                    f"Page {chunk.page}" if chunk.page else "",
                    chunk.section,
                )
                if x
            )
            result.sources.append(ref)
            lines.append(f"[{len(lines) + 1}] {ref.label} — {best[:550]}")
        result.summary = (
            "From your uploads\n" + "\n".join(lines)
            if lines
            else "The cited version is no longer available."
        )
        trace.answer = trace.answer.replace(previous, result.summary, 1)
    return trace


def view(db: DB, active: Active, item: ChatRun) -> RunView:
    prompt = db.scalar(
        select(Message.content).where(
            Message.owner_id == active.owner_id,
            Message.id == item.id,
            Message.conversation_id == item.conversation_id,
        )
    )
    if not prompt:
        raise missing()
    return RunView(
        id=item.id,
        conversation_id=item.conversation_id,
        status=item.status,
        instruction=prompt,
        created_at=item.created_at,
        trace=resolve_knowledge(db, active.owner_id, item, prompt),
        approval=approval_view(owned_approval(db, active, item.approval_id))
        if item.approval_id
        else None,
    )


def recover(db: DB, owner: UUID, item: ChatRun) -> ChatRun:
    if execution.expired(item):
        item = db.scalars(
            select(ChatRun)
            .where(ChatRun.owner_id == owner, ChatRun.id == item.id)
            .execution_options(populate_existing=True)
            .with_for_update()
        ).one()
        if execution.expired(item):
            execution.stop(
                db, item, "failed", "Run interrupted. Send the request again."
            )
    return item


@router.post("/messages", status_code=202)
def send(data: Send, db: DB, active: Active, background: BackgroundTasks) -> RunView:
    owner = active.owner_id
    # Serialize deduplication and quota checks per owner, including across tabs.
    db.scalar(select(User.id).where(User.id == owner).with_for_update())
    prior = db.scalar(
        select(ChatRun).where(
            ChatRun.owner_id == owner, ChatRun.request_id == data.request_id
        )
    )
    if prior:
        result = view(db, active, prior)
        if (
            result.instruction != data.instruction
            or (data.conversation_id and result.conversation_id != data.conversation_id)
            or data.agent != result.trace.selected
            or data.use_model != result.trace.use_model
        ):
            raise HTTPException(
                409, "This request ID already belongs to another instruction."
            )
        return result
    recent = db.scalar(
        select(func.count())
        .select_from(ChatRun)
        .where(
            ChatRun.owner_id == owner, ChatRun.created_at > now() - timedelta(minutes=1)
        )
    )
    if recent and recent >= 12:
        raise HTTPException(429, "Wait a minute before sending another instruction.")
    trace = plan(data.instruction, data.agent)
    if data.use_model:
        from app.access import model_requests, preferences
        from app.config import MODEL_REQUESTS

        if not preferences(db, owner).get("allow_model", True):
            raise HTTPException(403, "Model routing is disabled in Settings.")
        if model_requests(db, owner) >= MODEL_REQUESTS:
            raise HTTPException(429, "Daily model request budget reached.")
        audit(db, owner, "model.requested")
    trace.use_model = data.use_model
    if data.conversation_id:
        conversation = thread(db, owner, data.conversation_id)
        conversation.updated_at = now()
        # Reuse only validated agent labels, never prior messages or tool output.
        if not data.agent and re.fullmatch(
            r"(?:(?:how|what) about |and )?(?:today|tomorrow)[?.!]?",
            data.instruction,
            re.I,
        ):
            previous = db.scalar(
                select(ChatRun)
                .where(
                    ChatRun.owner_id == owner,
                    ChatRun.conversation_id == conversation.id,
                    ChatRun.status.in_(("completed", "partial")),
                )
                .order_by(ChatRun.created_at.desc())
                .limit(1)
            )
            if previous:
                agents = [
                    s.agent
                    for s in execution.load_trace(previous).steps
                    if s.tool in ("gate.plan", "productivity.plan")
                    and s.status == "completed"
                ]
                if agents:
                    trace = plan(data.instruction, suggested=agents)
                    trace.use_model = data.use_model
    else:
        initial = trace.steps[0].agent if trace.steps else AgentKey.productivity
        agent_id = db.scalars(select(Agent.id).where(Agent.key == initial)).one()
        conversation = Conversation(
            owner_id=owner, title=data.instruction[:80], agent_id=agent_id
        )
        db.add(conversation)
        db.flush()
    for current in db.scalars(
        select(ChatRun)
        .where(ChatRun.owner_id == owner, ChatRun.status.in_(execution.ACTIVE))
        .order_by(ChatRun.id)
    ):
        live = recover(db, owner, current)
        if live.status in execution.ACTIVE:
            raise HTTPException(409, "Wait for the current run or cancel it first.")
    rid = uuid4()
    db.add(
        Message(
            id=rid,
            conversation_id=conversation.id,
            owner_id=owner,
            role="user",
            content=data.instruction,
        )
    )
    item = ChatRun(
        id=rid,
        request_id=data.request_id,
        owner_id=owner,
        conversation_id=conversation.id,
        status="queued",
        details=trace.model_dump(mode="json"),
    )
    db.add(item)
    audit(db, owner, "chat.queued", rid)
    db.flush()
    result = view(db, active, item)
    db.commit()
    background.add_task(
        execution.execute, owner, rid, active.id, data.instruction, trace
    )
    return result


Offset = Annotated[int, Query(ge=0)]


@router.get("/conversations", response_model=list[Thread])
def conversations(db: DB, active: Active, offset: Offset = 0) -> list[Conversation]:
    return list(
        db.scalars(
            select(Conversation)
            .where(Conversation.owner_id == active.owner_id)
            .order_by(Conversation.updated_at.desc(), Conversation.id)
            .offset(offset)
            .limit(50)
        )
    )


@router.get("/conversations/{thread_id}/messages")
def history(
    thread_id: UUID, db: DB, active: Active, offset: Offset = 0
) -> list[RunView]:
    thread(db, active.owner_id, thread_id)
    items = db.scalars(
        select(ChatRun)
        .where(
            ChatRun.owner_id == active.owner_id, ChatRun.conversation_id == thread_id
        )
        .order_by(ChatRun.created_at.desc(), ChatRun.id)
        .offset(offset)
        .limit(25)
    )
    results = [view(db, active, recover(db, active.owner_id, item)) for item in items]
    db.commit()
    return results[::-1]


@router.get("/runs/{run_id}")
def status(run_id: UUID, db: DB, active: Active) -> RunView:
    result = view(
        db, active, recover(db, active.owner_id, lookup(db, active.owner_id, run_id))
    )
    db.commit()
    return result


@router.get("/runs/{run_id}/plan")
def steps(run_id: UUID, db: DB, active: Active) -> list[Step]:
    return status(run_id, db, active).trace.steps


@router.get("/runs/{run_id}/result")
def result(run_id: UUID, db: DB, active: Active) -> Trace:
    return status(run_id, db, active).trace


@router.post("/runs/{run_id}/cancel")
def cancel(run_id: UUID, db: DB, active: Active) -> RunView:
    item = lookup(db, active.owner_id, run_id, True)
    if item.status not in execution.ACTIVE:
        raise HTTPException(409, "Run is no longer cancellable.")
    execution.stop(db, item, "cancelled", "Cancelled by you.")
    result = view(db, active, item)
    db.commit()
    return result
