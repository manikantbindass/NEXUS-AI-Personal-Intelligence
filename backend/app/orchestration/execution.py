"""Persist progress at dependency boundaries. Background work owns its DB sessions."""

import asyncio
import copy
from datetime import timedelta
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import select, text
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

from app import database
from app.auth import now
from app.models import Agent, ChatRun, LoginSession, Message
from app.schemas import ApprovalRequest
from app.workspace import propose_clear

from . import agents, provider
from .plan import TOOLS, Result, Step, TaskInput, Trace, permitted, plan

ACTIVE = {"queued", "running"}
STEP_SECONDS = 4.0
RUN_SECONDS = 35
LEASE = timedelta(seconds=60)


def finish(db: Session, run: ChatRun, trace: Trace, status: str) -> None:
    run.status = status
    run.details = trace.model_dump(mode="json")
    db.add(
        Message(
            owner_id=run.owner_id,
            conversation_id=run.conversation_id,
            role="assistant",
            content=trace.answer,
        )
    )
    database.audit(db, run.owner_id, "chat." + status, run.id)


def stop(db: Session, run: ChatRun, status: str, reason: str) -> None:
    trace = Trace.model_validate(run.details)
    trace.answer = reason
    for step in trace.steps:
        if step.status in {"pending", "running"}:
            step.status = "cancelled" if status == "cancelled" else "failed"
            step.error = reason
    finish(db, run, trace, status)


def expired(run: ChatRun) -> bool:
    return run.status in ACTIVE and run.updated_at < now() - LEASE


def checkpoint(
    owner: UUID, run_id: UUID, session_id: UUID, trace: Trace, phase: str
) -> bool:
    with Session(database.engine) as db, db.begin():
        database.set_owner(db, owner)
        db.execute(text("SET LOCAL lock_timeout = '2s'"))
        run = db.scalar(
            select(ChatRun)
            .where(ChatRun.owner_id == owner, ChatRun.id == run_id)
            .with_for_update()
        )
        if (
            not run
            or run.status not in ACTIVE
            or (phase == "start" and run.status != "queued")
        ):
            return False
        if phase == "failed" or expired(run):
            stop(db, run, "failed", "Execution interrupted. Please retry.")
            return False
        valid = db.scalar(
            select(LoginSession.id).where(
                LoginSession.id == session_id,
                LoginSession.owner_id == owner,
                LoginSession.expires_at > now(),
                LoginSession.absolute_expiry > now(),
            )
        )
        if not valid:
            stop(db, run, "cancelled", "The initiating session ended.")
            return False
        if phase == "start":
            database.audit(db, owner, "chat.started", run.id)
        if phase == "finish":
            if trace.blocked:
                finish(db, run, trace, "blocked")
            elif not trace.steps:
                finish(db, run, trace, "clarify")
            else:
                success = sum(step.status == "completed" for step in trace.steps)
                status = (
                    "completed"
                    if success == len(trace.steps)
                    else "partial"
                    if success
                    else "failed"
                    if any(s.status == "failed" for s in trace.steps)
                    else "unavailable"
                )
                trace.answer = "\n\n".join(
                    (
                        (
                            s.agent.value.upper()
                            if s.agent.value in {"gate", "rbi"}
                            else s.agent.value.title()
                        )
                        + " · "
                        + (s.result.summary if s.result else s.error)
                    )
                    for s in trace.steps
                )
                finish(db, run, trace, status)
        elif phase == "review":
            step = trace.steps[0]
            prompt = db.scalar(
                select(Message.content).where(
                    Message.id == run.id, Message.owner_id == owner
                )
            )
            enabled = set(db.scalars(select(Agent.key).where(Agent.enabled)))
            if (
                not prompt
                or step.tool != "productivity.review"
                or not permitted(step, prompt, enabled)
            ):
                stop(db, run, "failed", "Review is not permitted.")
                return False
            step.attempts = 1
            try:
                approval = propose_clear(
                    db, owner, ApprovalRequest(action="tasks.clear_completed")
                )
            except HTTPException as exc:
                if exc.status_code != 409:
                    raise
                trace.answer = "There are no completed tasks to review."
            else:
                run.approval_id = approval.id
                trace.answer = f"Review {len(approval.snapshot)} completed tasks in Approvals. No tasks have been deleted."
            step.result = Result(summary=trace.answer)
            step.status = "completed"
            finish(db, run, trace, "completed")
        else:
            run.status = "running"
            run.details = trace.model_dump(mode="json")
        return True


async def execute_step(owner: UUID, step: Step, data: TaskInput) -> None:
    if not TOOLS[step.tool].available:
        step.status = "unavailable"
        step.error = step.description
        return
    for attempt in (1, 2):
        step.attempts = attempt
        try:
            step.result = await asyncio.wait_for(
                asyncio.to_thread(agents.invoke, owner, step, data), STEP_SECONDS
            )
            step.status = "completed"
            return
        except (TimeoutError, OperationalError):
            if attempt == 1:
                await asyncio.sleep(0.1)
                continue
            step.error = "Read timed out or service unavailable after two attempts."
        except PermissionError:
            step.error = "This tool is unavailable or not authorized."
        except Exception:
            step.error = "Unable to complete this step."
        step.status = "failed"
        return


async def execute(
    owner: UUID, run_id: UUID, session_id: UUID, prompt: str, trace: Trace
) -> None:
    async def save(phase: str) -> bool:
        return await asyncio.to_thread(
            checkpoint, owner, run_id, session_id, copy.deepcopy(trace), phase
        )

    async def run() -> None:
        if not await save("start"):
            return
        if trace.use_model and not trace.blocked and not trace.steps:
            reply = await provider.suggest(provider.configured(), prompt, trace)
            hinted = plan(prompt, trace.selected, reply.agents)
            trace.steps = hinted.steps
            trace.answer = hinted.answer
        if trace.steps and trace.steps[0].tool == "productivity.review":
            await save("review")
            return
        completed: dict[str, Result] = {}
        while waiting := [s for s in trace.steps if s.status == "pending"]:
            ready = [s for s in waiting if all(d in completed for d in s.depends_on)]
            if not ready:
                for step in waiting:
                    step.status = "skipped"
                    step.error = "A prerequisite did not complete."
                break
            for step in ready:
                step.status = "running"
            if not await save("progress"):
                return
            await asyncio.gather(
                *(
                    execute_step(
                        owner,
                        step,
                        TaskInput(
                            instruction=prompt,
                            prior={key: completed[key] for key in step.depends_on},
                        ),
                    )
                    for step in ready
                )
            )
            completed.update({s.tool: s.result for s in ready if s.result})
        await save("finish")

    try:
        await asyncio.wait_for(run(), RUN_SECONDS)
    except Exception:
        # Last durable state remains recoverable on read during a database outage.
        try:
            await save("failed")
        except Exception:
            return
