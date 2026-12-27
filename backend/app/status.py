"""Small, owner-scoped summary for Overview and Settings."""

import json
from datetime import timedelta
from typing import Any
from uuid import UUID

from sqlalchemy import Integer, func, select
from sqlalchemy.orm import Session

from app.access import model_requests
from app.auth import now
from app.config import LIBRARY_MB, MODEL_REQUESTS, SERVERLESS
from app.models import (
    ChatRun,
    GitRepository,
    IndexJob,
    KnowledgeDocument,
    KnowledgeUsage,
    Workflow,
    WorkflowNotice,
    WorkflowRun,
    WorkflowVersion,
)
from app.operations import worker_state
from app.orchestration.provider import configured


def summary(db: Session, owner: UUID) -> dict[str, Any]:
    active = (Workflow.owner_id == owner, Workflow.status == "ACTIVE")
    upcoming = db.execute(
        select(Workflow.due, WorkflowVersion.definition)
        .join(WorkflowVersion)
        .where(
            *active,
            Workflow.due.is_not(None),
            WorkflowVersion.version == Workflow.version,
        )
        .order_by(Workflow.due)
        .limit(1)
    ).first()
    # Independent scalar aggregates share one round trip without joining unrelated
    # collections and multiplying their row counts.
    counts = (
        db.execute(
            select(
                select(func.count(Workflow.id))
                .where(*active)
                .scalar_subquery()
                .label("active"),
                select(KnowledgeUsage.requests)
                .where(KnowledgeUsage.owner_id == owner)
                .scalar_subquery()
                .label("searches"),
                select(func.sum(IndexJob.metrics["embedded"].astext.cast(Integer)))
                .where(IndexJob.owner_id == owner)
                .scalar_subquery()
                .label("embedded"),
                select(WorkflowRun.checkpoint)
                .where(WorkflowRun.owner_id == owner, WorkflowRun.status == "COMPLETED")
                .order_by(WorkflowRun.finished.desc())
                .limit(1)
                .scalar_subquery()
                .label("report"),
                select(WorkflowNotice.message)
                .where(WorkflowNotice.owner_id == owner, WorkflowNotice.unread)
                .order_by(WorkflowNotice.created_at.desc())
                .limit(1)
                .scalar_subquery()
                .label("notice"),
                select(GitRepository.id)
                .where(GitRepository.owner_id == owner, GitRepository.problem != "")
                .exists()
                .label("repo_problem"),
                func.count(KnowledgeDocument.id).label("entries"),
                func.sum(KnowledgeDocument.size).label("used"),
                func.sum(KnowledgeDocument.chunks).label("chunks"),
            ).where(KnowledgeDocument.owner_id == owner)
        )
        .mappings()
        .one()
    )
    runs = {
        k: v
        for k, v in db.execute(
            select(WorkflowRun.status, func.count())
            .where(
                WorkflowRun.owner_id == owner,
                (WorkflowRun.status != "WAITING_FOR_APPROVAL")
                | (WorkflowRun.ready > now()),
            )
            .group_by(WorkflowRun.status)
        )
    }
    totals = db.execute(
        select(
            *(
                func.sum(ChatRun.details[k].astext.cast(Integer))
                for k in ("input_tokens", "output_tokens", "provider_attempts")
            )
        ).where(
            ChatRun.owner_id == owner, ChatRun.created_at >= now() - timedelta(days=1)
        )
    ).one()
    provider = configured()
    states = worker_state()
    return dict(
        workers=states,
        serverless=SERVERLESS,
        active=counts["active"],
        next_name=json.loads(upcoming[1])["name"] if upcoming else None,
        next_time=upcoming[0] if upcoming else None,
        latest=json.loads(counts["report"])["name"] if counts["report"] else None,
        notice=counts["notice"],
        approvals=runs.get("WAITING_FOR_APPROVAL", 0),
        completed=runs.get("COMPLETED", 0),
        failed=runs.get("FAILED", 0),
        documents=counts["entries"],
        used=counts["used"] or 0,
        limit=LIBRARY_MB,
        chunks=counts["chunks"] or 0,
        embedded=counts["embedded"] or 0,
        searches=counts["searches"] or 0,
        model=provider.name if provider else None,
        model_requests=model_requests(db, owner),
        model_limit=MODEL_REQUESTS,
        tokens=(totals[0] or 0) + (totals[1] or 0)
        if totals[0] is not None or totals[1] is not None
        else None,
        attempts=totals[2] or 0,
        repo_problem=counts["repo_problem"],
    )
