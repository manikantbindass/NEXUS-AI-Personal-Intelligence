from datetime import timedelta
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import select

from app.auth import Active, now
from app.database import DB, audit
from app.google.api import registry
from app.models import Approval, LoginSession, Task
from app.schemas import (
    AgentView,
    ApprovalRequest,
    ApprovalView,
    Decision,
    TaskCreate,
    TaskUpdate,
    TaskView,
)

router = APIRouter(prefix="/v1", tags=["Workspace"])
Offset = Annotated[int, Query(ge=0)]
PAGE = 50


def missing() -> HTTPException:
    return HTTPException(404, "Record not found.")


@router.get("/agents", response_model=list[AgentView])
def agents(db: DB, active: Active) -> list[AgentView]:
    return registry(db, active.owner_id)


@router.get("/agents/{key}", response_model=AgentView)
def agent(key: str, db: DB, active: Active) -> AgentView:
    item = next((a for a in registry(db, active.owner_id) if a.key == key), None)
    if not item:
        raise missing()
    return item


@router.get("/tasks", response_model=list[TaskView])
def tasks(db: DB, active: Active, offset: Offset = 0) -> list[Task]:
    return list(
        db.scalars(
            select(Task)
            .where(Task.owner_id == active.owner_id)
            .order_by(Task.created_at.desc(), Task.id)
            .limit(PAGE)
            .offset(offset)
        )
    )


@router.post("/tasks", status_code=201, response_model=TaskView)
def create_task(data: TaskCreate, db: DB, active: Active) -> Task:
    item = Task(owner_id=active.owner_id, **data.model_dump())
    db.add(item)
    db.flush()
    audit(db, active.owner_id, "task.created", item.id)
    db.commit()
    return item


def owned_task(db: DB, active: Active, task_id: UUID, lock: bool = False) -> Task:
    query = select(Task).where(Task.id == task_id, Task.owner_id == active.owner_id)
    item = db.scalar(query.with_for_update() if lock else query)
    if not item:
        raise missing()
    return item


@router.get("/tasks/{task_id}", response_model=TaskView)
def task(task_id: UUID, db: DB, active: Active) -> Task:
    return owned_task(db, active, task_id)


@router.patch("/tasks/{task_id}")
def edit_task(task_id: UUID, data: TaskUpdate, db: DB, active: Active) -> TaskView:
    item = owned_task(db, active, task_id, True)
    changes = data.model_dump(exclude_unset=True)
    if not changes or any(v is None and k != "due_date" for k, v in changes.items()):
        raise HTTPException(
            422, "Provide a title, completion state, category or deadline."
        )
    for field, value in changes.items():
        setattr(item, field, value)
    audit(db, active.owner_id, "task.updated", item.id)
    db.flush()
    result = TaskView.model_validate(item)
    db.commit()
    return result


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: UUID, db: DB, active: Active) -> None:
    item = owned_task(db, active, task_id, True)
    db.delete(item)
    audit(db, active.owner_id, "task.deleted", item.id)
    db.commit()


def snapshot(items: list[Task]) -> list[dict[str, str]]:
    return [
        {"id": str(t.id), "title": t.title, "updated_at": t.updated_at.isoformat()}
        for t in items
    ]


def approval_view(item: Approval) -> ApprovalView:
    result = ApprovalView.model_validate(item)
    if result.status == "pending" and result.expires_at <= now():
        result.status = "expired"
    return result


@router.post("/approvals", status_code=201)
def request_clear(data: ApprovalRequest, db: DB, active: Active) -> ApprovalView:
    item = propose_clear(db, active.owner_id, data)
    db.commit()
    return approval_view(item)


def propose_clear(db: DB, owner_id: UUID, data: ApprovalRequest) -> Approval:
    """Prepare up to 50 completed tasks for explicit, one-time deletion."""
    items = list(
        db.scalars(
            select(Task)
            .where(Task.owner_id == owner_id, Task.completed)
            .order_by(Task.id)
            .limit(PAGE)
        )
    )
    if not items:
        raise HTTPException(409, "There are no completed tasks to review.")
    item = Approval(
        owner_id=owner_id,
        action=data.action,
        snapshot=snapshot(items),
        expires_at=now() + timedelta(minutes=10),
    )
    db.add(item)
    db.flush()
    audit(db, owner_id, "approval.requested", item.id)
    return item


@router.get("/approvals")
def approvals(db: DB, active: Active, offset: Offset = 0) -> list[ApprovalView]:
    return [
        approval_view(item)
        for item in db.scalars(
            select(Approval)
            .where(Approval.owner_id == active.owner_id)
            .order_by(Approval.created_at.desc(), Approval.id)
            .limit(PAGE)
            .offset(offset)
        )
    ]


def owned_approval(
    db: DB, active: Active, approval_id: UUID, lock: bool = False
) -> Approval:
    query = select(Approval).where(
        Approval.id == approval_id, Approval.owner_id == active.owner_id
    )
    item = db.scalar(query.with_for_update() if lock else query)
    if not item:
        raise missing()
    return item


@router.get("/approvals/{approval_id}")
def approval(approval_id: UUID, db: DB, active: Active) -> ApprovalView:
    return approval_view(owned_approval(db, active, approval_id))


@router.post("/approvals/{approval_id}/decision")
def decide(approval_id: UUID, data: Decision, db: DB, active: Active) -> ApprovalView:
    item = owned_approval(db, active, approval_id, True)
    if item.status != "pending" or item.action != "tasks.clear_completed":
        raise HTTPException(409, "This request is no longer actionable.")
    status = "rejected"
    if item.expires_at <= now():
        status = "expired"
    elif data.decision == "approve":
        ids = [UUID(row["id"]) for row in item.snapshot]
        items = list(
            db.scalars(
                select(Task)
                .where(
                    Task.id.in_(ids), Task.owner_id == active.owner_id, Task.completed
                )
                .order_by(Task.id)
                .with_for_update()
            )
        )
        # A logout, password change or rotation may have occurred during the wait.
        valid_session = db.scalar(
            select(LoginSession.id)
            .where(
                LoginSession.owner_id == active.owner_id,
                LoginSession.digest == active.digest,
            )
            .with_for_update()
        )
        if not valid_session:
            raise HTTPException(401, "Sign in to continue.")
        if (
            item.expires_at <= now()
            or min(active.expires_at, active.absolute_expiry) <= now()
        ):
            status = "expired"
        elif snapshot(items) != item.snapshot:
            status = "stale"
        else:
            status = "approved"
            for task_item in items:
                db.delete(task_item)
                audit(db, active.owner_id, "task.deleted", task_item.id)
    item.status = status
    item.decided_at = now()
    audit(db, active.owner_id, f"approval.{status}", item.id)
    db.commit()
    if status in ("expired", "stale"):
        raise HTTPException(
            409, "Request expired or tasks changed. Request a new review."
        )
    return approval_view(item)
