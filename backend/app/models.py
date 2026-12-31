from datetime import date, datetime
from uuid import UUID, uuid4

from sqlalchemy import (
    ARRAY,
    REAL,
    CheckConstraint,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    LargeBinary,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from sqlalchemy.types import TypeDecorator

from app.config import CIPHER


class Secret(TypeDecorator[str]):
    """Encrypt credentials before binding any integration insert or update."""

    impl = LargeBinary
    cache_ok = True

    def process_bind_param(self, value: str | None, dialect: object) -> bytes | None:
        return CIPHER.encrypt(value.encode()) if value is not None else None

    def process_result_value(self, value: bytes | None, dialect: object) -> str | None:
        return CIPHER.decrypt(value).decode() if value is not None else None


class Base(DeclarativeBase):
    type_annotation_map = {datetime: DateTime(timezone=True)}


class Record(Base):
    __abstract__ = True
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now()
    )


class Owned(Record):
    __abstract__ = True
    owner_id: Mapped[UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )


class User(Record):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("role IN ('owner','viewer')", name="valid_account_role"),
    )
    role: Mapped[str] = mapped_column(String(12), server_default="owner")
    access_expires_at: Mapped[datetime | None]
    email: Mapped[str] = mapped_column(String(254), unique=True)
    password_hash: Mapped[str]


class LoginIdentity(Owned):
    __tablename__ = "login_identities"
    __table_args__ = (UniqueConstraint("owner_id", "provider"),)
    provider: Mapped[str] = mapped_column(String(24))
    fingerprint: Mapped[str] = mapped_column(String(64), unique=True)


class UserProfile(Owned):
    __tablename__ = "user_profiles"
    __table_args__ = (UniqueConstraint("owner_id"),)
    display_name: Mapped[str] = mapped_column(String(80))
    timezone: Mapped[str] = mapped_column(String(64), default="Asia/Kolkata")
    preferences: Mapped[dict[str, object]] = mapped_column(JSONB, server_default="{}")


class LoginSession(Owned):
    __tablename__ = "sessions"
    digest: Mapped[str] = mapped_column(String(64), unique=True)
    expires_at: Mapped[datetime] = mapped_column(index=True)
    absolute_expiry: Mapped[datetime]


class Agent(Record):
    __tablename__ = "agents"
    key: Mapped[str] = mapped_column(String(48), unique=True)
    description: Mapped[str]
    enabled: Mapped[bool]


class Conversation(Owned):
    __tablename__ = "conversations"
    __table_args__ = (UniqueConstraint("owner_id", "id"),)
    title: Mapped[str]
    agent_id: Mapped[UUID] = mapped_column(ForeignKey("agents.id"), index=True)


class Message(Owned):
    __tablename__ = "messages"
    __table_args__ = (
        ForeignKeyConstraint(
            ["owner_id", "conversation_id"],
            ["conversations.owner_id", "conversations.id"],
            ondelete="CASCADE",
        ),
        Index("ix_message_thread", "conversation_id", "created_at"),
    )
    conversation_id: Mapped[UUID]
    role: Mapped[str] = mapped_column(String(24))
    content: Mapped[str]


class ChatRun(Owned):
    """The run ID also identifies its initiating user message."""

    __tablename__ = "chat_runs"
    __table_args__ = (
        ForeignKeyConstraint(
            ["conversation_id", "owner_id"],
            ["conversations.id", "conversations.owner_id"],
            ondelete="CASCADE",
        ),
        UniqueConstraint("owner_id", "request_id"),
        Index("ix_run_thread", "conversation_id", "created_at"),
    )
    request_id: Mapped[UUID]
    conversation_id: Mapped[UUID]
    status: Mapped[str] = mapped_column(String(24))
    details: Mapped[dict[str, object]] = mapped_column(JSONB)
    approval_id: Mapped[UUID | None] = mapped_column(ForeignKey("approvals.id"))


class Task(Owned):
    __tablename__ = "tasks"
    __table_args__ = (
        Index("ix_tasks_progress", "owner_id", "completed", "created_at"),
    )
    title: Mapped[str] = mapped_column(String(180))
    completed: Mapped[bool] = mapped_column(default=False)
    due_date: Mapped[date | None]
    category: Mapped[str] = mapped_column(String(24), server_default="Personal")


class ResearchReport(Owned):
    __tablename__ = "research_reports"
    agent_id: Mapped[UUID] = mapped_column(ForeignKey("agents.id"), index=True)
    title: Mapped[str]
    body: Mapped[str]


class Integration(Owned):
    __tablename__ = "integrations"
    __table_args__ = (UniqueConstraint("owner_id", "provider"),)
    provider: Mapped[str] = mapped_column(String(64))
    credential: Mapped[str] = mapped_column(Secret())


class Approval(Owned):
    __tablename__ = "approvals"
    __table_args__ = (
        Index("ix_approvals_pending", "owner_id", "status", "expires_at"),
        CheckConstraint(
            "status in ('pending','approved','rejected','expired','stale')",
            name="approval_status",
        ),
    )
    action: Mapped[str] = mapped_column(String(64))
    snapshot: Mapped[list[dict[str, str]]] = mapped_column(JSONB)
    status: Mapped[str] = mapped_column(String(16), default="pending")
    expires_at: Mapped[datetime]
    decided_at: Mapped[datetime | None]


class AuditLog(Record):
    __tablename__ = "audit_logs"
    __table_args__ = (Index("ix_audit_owner_time", "owner_id", "created_at"),)
    owner_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL")
    )
    event: Mapped[str] = mapped_column(String(64))
    target_id: Mapped[UUID | None]


class ScheduledJob(Owned):
    __tablename__ = "scheduled_jobs"
    __table_args__ = (UniqueConstraint("owner_id", "execution_key"),)
    agent_id: Mapped[UUID] = mapped_column(ForeignKey("agents.id"), index=True)
    execution_key: Mapped[str] = mapped_column(String(160))
    run_at: Mapped[datetime] = mapped_column(index=True)


class KnowledgeCollection(Owned):
    __tablename__ = "knowledge_collections"
    __table_args__ = (
        UniqueConstraint("owner_id", "id"),
        UniqueConstraint("owner_id", "name"),
    )
    name: Mapped[str] = mapped_column(String(80))


class KnowledgeDocument(Owned):
    __tablename__ = "knowledge_documents"
    __table_args__ = (
        UniqueConstraint("owner_id", "sha256"),
        UniqueConstraint("owner_id", "id"),
        ForeignKeyConstraint(
            ["owner_id", "collection_id"],
            ["knowledge_collections.owner_id", "knowledge_collections.id"],
        ),
        Index("ix_knowledge_state", "owner_id", "status"),
    )
    collection_id: Mapped[UUID | None]
    version: Mapped[int] = mapped_column(server_default="0")
    status: Mapped[str] = mapped_column(String(16), server_default="FAILED")
    kind: Mapped[str] = mapped_column(String(10), server_default="")
    size: Mapped[int] = mapped_column(server_default="0")
    original: Mapped[bytes | None] = mapped_column(LargeBinary, deferred=True)
    indexed_at: Mapped[datetime | None]
    chunks: Mapped[int] = mapped_column(server_default="0")
    problem: Mapped[str] = mapped_column(server_default="")
    filename: Mapped[str] = mapped_column(String(255))
    sha256: Mapped[str] = mapped_column(String(64))
    pages: Mapped[int]


class IndexJob(Owned):
    """A version retains its digest and processing history, never obsolete source bytes."""

    __tablename__ = "knowledge_jobs"
    __table_args__ = (
        ForeignKeyConstraint(
            ["owner_id", "document_id"],
            ["knowledge_documents.owner_id", "knowledge_documents.id"],
            ondelete="CASCADE",
        ),
        UniqueConstraint("document_id", "version"),
    )
    document_id: Mapped[UUID]
    version: Mapped[int]
    digest: Mapped[str]
    filename: Mapped[str]
    status: Mapped[str]
    lease: Mapped[UUID | None]
    started: Mapped[datetime | None]
    attempts: Mapped[int] = mapped_column(default=0)
    model: Mapped[str] = mapped_column(default="")
    metrics: Mapped[dict[str, object]] = mapped_column(JSONB, default=dict)


class KnowledgeChunk(Owned):
    __tablename__ = "knowledge_chunks"
    __table_args__ = (
        ForeignKeyConstraint(
            ["owner_id", "document_id"],
            ["knowledge_documents.owner_id", "knowledge_documents.id"],
            ondelete="CASCADE",
        ),
        UniqueConstraint("document_id", "ordinal"),
        Index("ix_chunk_reuse", "owner_id", "model", "digest"),
    )
    document_id: Mapped[UUID]
    version: Mapped[int]
    ordinal: Mapped[int]
    page: Mapped[int | None]
    section: Mapped[str] = mapped_column(Secret())
    body: Mapped[str] = mapped_column(Secret())
    digest: Mapped[str]
    model: Mapped[str]
    embedding: Mapped[list[float]] = mapped_column(ARRAY(REAL))


class KnowledgeUsage(Owned):
    __tablename__ = "knowledge_usage"
    __table_args__ = (UniqueConstraint("owner_id"),)
    requests: Mapped[int]
    token_estimate: Mapped[int]
    latency_ms: Mapped[int]


class Opportunity(Owned):
    __tablename__ = "opportunities"
    __table_args__ = (
        UniqueConstraint("owner_id", "url"),
        UniqueConstraint("owner_id", "source_key"),
        UniqueConstraint("owner_id", "id"),
        Index("ix_opportunity_pipeline", "owner_id", "status"),
    )
    source_key: Mapped[str | None]
    listing: Mapped[dict[str, object]] = mapped_column(JSONB, server_default="{}")
    tracking: Mapped[str | None] = mapped_column(Secret())
    title: Mapped[str]
    company: Mapped[str]
    location: Mapped[str]
    mode: Mapped[str]
    experience: Mapped[str]
    skills: Mapped[str]
    url: Mapped[str]
    description: Mapped[str]
    status: Mapped[str]
    notes: Mapped[str]


class StudyEntry(Owned):
    test_time: Mapped[str | None] = mapped_column(String(5))
    exam_paper: Mapped[str | None] = mapped_column(Secret(), deferred=True)
    __tablename__ = "study_entries"
    __table_args__ = (
        Index("ix_study_schedule", "owner_id", "day"),
        CheckConstraint(
            "correct >= 0 AND correct <= questions AND minutes >= 0",
            name="valid_study_metrics",
        ),
    )
    subject: Mapped[str]
    title: Mapped[str]
    day: Mapped[date]
    kind: Mapped[str]
    completed: Mapped[bool]
    minutes: Mapped[int]
    questions: Mapped[int]
    correct: Mapped[int]


class Bookmark(Owned):
    """User-entered reading list. No automatic downloads or document storage."""

    __tablename__ = "bookmarks"
    title: Mapped[str]
    category: Mapped[str]
    kind: Mapped[str]
    source: Mapped[str]
    url: Mapped[str]
    published: Mapped[date | None]
    tags: Mapped[str]
    notes: Mapped[str]
    saved: Mapped[bool]


class FinanceState(Owned):
    __tablename__ = "finance_states"
    __table_args__ = (UniqueConstraint("owner_id"),)
    preferences: Mapped[str] = mapped_column(Secret(), default="{}")
    checks: Mapped[dict[str, object]] = mapped_column(JSONB, default=dict)
    next_run: Mapped[datetime | None] = mapped_column(index=True)


class FinancialRelease(Owned):
    """Immutable versions. No contents or credentials are indexed in plaintext."""

    __tablename__ = "financial_releases"
    __table_args__ = (
        UniqueConstraint("owner_id", "identity", "version"),
        UniqueConstraint("owner_id", "id"),
        Index("ix_finance_timeline", "owner_id", "published"),
    )
    identity: Mapped[str]
    version: Mapped[int]
    digest: Mapped[str]
    published: Mapped[date | None]
    provider: Mapped[str]
    content: Mapped[str] = mapped_column(Secret())


class FinanceExercise(Owned):
    __tablename__ = "finance_exercises"
    __table_args__ = (
        ForeignKeyConstraint(
            ["owner_id", "release_id"],
            ["financial_releases.owner_id", "financial_releases.id"],
            ondelete="CASCADE",
        ),
    )
    release_id: Mapped[UUID] = mapped_column(index=True)
    payload: Mapped[str] = mapped_column(Secret())
    finished: Mapped[datetime | None]


class Project(Owned):
    __tablename__ = "projects"
    title: Mapped[str]
    stack: Mapped[str]
    url: Mapped[str]
    documentation: Mapped[str]
    progress: Mapped[int]


class GoogleState(Owned):
    __tablename__ = "google_states"
    __table_args__ = (UniqueConstraint("owner_id"),)
    pending: Mapped[str | None] = mapped_column(Secret())
    preferences: Mapped[dict[str, object]] = mapped_column(JSONB, default=dict)
    cursor: Mapped[str | None] = mapped_column(Secret())
    events: Mapped[str | None] = mapped_column(Secret())
    synced: Mapped[datetime | None]
    attempted: Mapped[datetime | None]
    next_run: Mapped[datetime | None] = mapped_column(index=True)
    failure: Mapped[str | None]
    briefing: Mapped[str | None] = mapped_column(Secret())


class GoogleMail(Owned):
    __tablename__ = "google_mail"
    __table_args__ = (
        UniqueConstraint("owner_id", "remote_id"),
        Index("ix_google_received", "owner_id", "received"),
    )
    remote_id: Mapped[str]
    received: Mapped[datetime]
    category: Mapped[str]
    important: Mapped[bool]
    unread: Mapped[bool]
    facts: Mapped[str] = mapped_column(Secret())


class GoogleReview(Owned):
    __tablename__ = "google_reviews"
    __table_args__ = (
        Index("ix_google_review", "owner_id", "status", "expires_at"),
        CheckConstraint(
            "status in ('pending','rejected','expired','claimed','completed','unknown','failed')"
        ),
    )
    action: Mapped[str]
    payload: Mapped[str] = mapped_column(Secret())
    status: Mapped[str] = mapped_column(default="pending")
    expires_at: Mapped[datetime]


class CareerState(Owned):
    __tablename__ = "career_states"
    __table_args__ = (UniqueConstraint("owner_id"),)
    settings: Mapped[str] = mapped_column(Secret())
    next_run: Mapped[datetime | None] = mapped_column(index=True)
    monitor: Mapped[dict[str, object]] = mapped_column(JSONB, default=dict)
    reports: Mapped[str] = mapped_column(Secret(), default="[]")


class Resume(Owned):
    __tablename__ = "resumes"
    __table_args__ = (UniqueConstraint("owner_id", "checksum"),)
    checksum: Mapped[str]
    filename: Mapped[str] = mapped_column(Secret())
    original: Mapped[str] = mapped_column(Secret(), deferred=True)
    extracted: Mapped[str] = mapped_column(Secret(), deferred=True)
    profile: Mapped[str] = mapped_column(Secret())
    reviewed: Mapped[bool] = mapped_column(default=False)


class CareerEvent(Owned):
    __tablename__ = "career_events"
    __table_args__ = (
        ForeignKeyConstraint(
            ["owner_id", "job_id"],
            ["opportunities.owner_id", "opportunities.id"],
            ondelete="CASCADE",
        ),
        Index("ix_career_timeline", "owner_id", "job_id", "created_at"),
    )
    job_id: Mapped[UUID]
    kind: Mapped[str]
    detail: Mapped[str] = mapped_column(Secret())


class GateProfile(Owned):
    __tablename__ = "gate_profiles"
    __table_args__ = (
        UniqueConstraint("owner_id", "paper", "year"),
        UniqueConstraint("owner_id", "id"),
    )
    year: Mapped[int]
    paper: Mapped[str]
    active: Mapped[bool]
    settings: Mapped[str] = mapped_column(Secret())
    progress: Mapped[str] = mapped_column(Secret(), default="{}")
    next_run: Mapped[datetime | None] = mapped_column(index=True)


Index(
    "uq_gate_active",
    GateProfile.owner_id,
    unique=True,
    postgresql_where=GateProfile.active.is_(True),
)


class GateMaterial(Owned):
    __tablename__ = "gate_materials"
    __table_args__ = (
        ForeignKeyConstraint(
            ["owner_id", "profile_id"],
            ["gate_profiles.owner_id", "gate_profiles.id"],
            ondelete="CASCADE",
        ),
        UniqueConstraint("profile_id", "kind", "fingerprint"),
    )
    profile_id: Mapped[UUID]
    kind: Mapped[str]
    fingerprint: Mapped[str]
    body: Mapped[str] = mapped_column(Secret())


class GateSession(Owned):
    __tablename__ = "gate_sessions"
    __table_args__ = (
        ForeignKeyConstraint(
            ["owner_id", "profile_id"],
            ["gate_profiles.owner_id", "gate_profiles.id"],
            ondelete="CASCADE",
        ),
        Index("ix_gate_history", "profile_id", "created_at"),
    )
    profile_id: Mapped[UUID]
    deadline: Mapped[datetime] = mapped_column(index=True)
    finished: Mapped[datetime | None]
    payload: Mapped[str] = mapped_column(Secret())


Index(
    "uq_gate_running",
    GateSession.owner_id,
    unique=True,
    postgresql_where=GateSession.finished.is_(None),
)


class GitRepository(Owned):
    __tablename__ = "git_repositories"
    __table_args__ = (
        UniqueConstraint("owner_id", "id"),
        UniqueConstraint("owner_id", "remote"),
    )
    installation: Mapped[str]
    selection_page: Mapped[int]
    remote: Mapped[str]
    name: Mapped[str] = mapped_column(Secret())
    phase: Mapped[str] = mapped_column(Secret(), default="")
    blocker: Mapped[str] = mapped_column(Secret(), default="")
    monitored: Mapped[bool] = mapped_column(default=False)
    due: Mapped[datetime | None]
    synced: Mapped[datetime | None]
    problem: Mapped[str] = mapped_column(default="")
    delivery: Mapped[str] = mapped_column(default="")


class GitChild(Owned):
    __abstract__ = True
    repository: Mapped[UUID]
    payload: Mapped[str] = mapped_column(Secret())


def git_parent() -> ForeignKeyConstraint:
    return ForeignKeyConstraint(
        ["owner_id", "repository"],
        ["git_repositories.owner_id", "git_repositories.id"],
        ondelete="CASCADE",
    )


class GitRecord(GitChild):
    """Versioned snapshots and individually keyed issues, PRs, runs, findings and project events."""

    __tablename__ = "git_records"
    __table_args__ = (git_parent(), UniqueConstraint("repository", "kind", "key"))
    kind: Mapped[str]
    key: Mapped[str]
    unread: Mapped[bool] = mapped_column(default=False)


class Handoff(GitChild):
    __tablename__ = "git_handoffs"
    __table_args__ = (git_parent(), Index("ix_git_history", "repository", "created_at"))
    status: Mapped[str] = mapped_column(default="pending")
    expires: Mapped[datetime]
    decided: Mapped[datetime | None]
    report: Mapped[str] = mapped_column(Secret(), default="")


class Workflow(Owned):
    __tablename__ = "workflows"
    __table_args__ = (
        UniqueConstraint("owner_id", "id"),
        Index("ix_workflow_due", "owner_id", "status", "due"),
    )
    version: Mapped[int]
    status: Mapped[str]
    due: Mapped[datetime | None]
    activated: Mapped[datetime | None]
    event: Mapped[str]
    reported: Mapped[list[str]] = mapped_column(JSONB, default=list)


class WorkflowVersion(Owned):
    __tablename__ = "workflow_versions"
    __table_args__ = (
        ForeignKeyConstraint(
            ["owner_id", "flow"],
            ["workflows.owner_id", "workflows.id"],
            ondelete="CASCADE",
        ),
        UniqueConstraint("owner_id", "flow", "version"),
    )
    flow: Mapped[UUID]
    version: Mapped[int]
    definition: Mapped[str] = mapped_column(Secret())


class WorkflowRun(Owned):
    __tablename__ = "workflow_runs"
    __table_args__ = (
        ForeignKeyConstraint(
            ["owner_id", "flow", "version"],
            [
                "workflow_versions.owner_id",
                "workflow_versions.flow",
                "workflow_versions.version",
            ],
            ondelete="CASCADE",
        ),
        UniqueConstraint("owner_id", "flow", "identity"),
        UniqueConstraint("owner_id", "id"),
        Index("ix_workflow_queue", "owner_id", "status", "ready"),
    )
    flow: Mapped[UUID]
    version: Mapped[int]
    identity: Mapped[str]
    status: Mapped[str]
    ready: Mapped[datetime]
    lease: Mapped[UUID | None]
    started: Mapped[datetime | None]
    finished: Mapped[datetime | None]
    checkpoint: Mapped[str] = mapped_column(Secret())


class WorkflowEvent(Owned):
    __tablename__ = "workflow_events"
    __table_args__ = (
        UniqueConstraint("owner_id", "kind", "fingerprint"),
        Index("ix_event_queue", "owner_id", "status", "ready"),
    )
    kind: Mapped[str]
    fingerprint: Mapped[str]
    status: Mapped[str]
    ready: Mapped[datetime]
    attempts: Mapped[int] = mapped_column(default=0)
    deliveries: Mapped[int] = mapped_column(default=0)


class WorkflowNotice(Owned):
    __tablename__ = "workflow_notices"
    __table_args__ = (
        ForeignKeyConstraint(
            ["owner_id", "run"],
            ["workflow_runs.owner_id", "workflow_runs.id"],
            ondelete="CASCADE",
        ),
        UniqueConstraint("owner_id", "run", "key"),
        Index("ix_flow_notice", "owner_id", "unread", "created_at"),
    )
    run: Mapped[UUID]
    key: Mapped[str]
    category: Mapped[str]
    priority: Mapped[str]
    agent: Mapped[str]
    unread: Mapped[bool] = mapped_column(default=True)
    message: Mapped[str] = mapped_column(Secret())
