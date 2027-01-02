"""Owner-scoped data for the command center. No third-party requests."""

from datetime import date, datetime
from typing import Annotated, Literal, Self, TypeVar
from uuid import UUID
from zoneinfo import ZoneInfo

from fastapi import APIRouter, HTTPException, Query
from pydantic import AfterValidator, Field, HttpUrl, TypeAdapter, model_validator
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app.auth import Active, now
from app.career.contracts import Stage
from app.career.service import manual
from app.career.sources import canonical
from app.database import DB, audit
from app.google.api import registry, snapshot
from app.models import (
    Approval,
    AuditLog,
    Bookmark,
    ChatRun,
    GitRecord,
    Integration,
    Opportunity,
    Owned,
    Project,
    ResearchReport,
    StudyEntry,
    Task,
    UserProfile,
    WorkflowNotice,
)
from app.rbi.service import alert_count
from app.schemas import AgentView, ApprovalView, Input, Name, Output, TaskView, Title
from app.status import summary
from app.workspace import approval_view, missing

router = APIRouter(prefix="/v1/dashboard", tags=["Command center"])


def link(value: str) -> str:
    url = TypeAdapter(HttpUrl).validate_python(value)
    if url.username or url.password:
        raise ValueError("Use a public link without credentials")
    return str(url)


Link = Annotated[str, AfterValidator(link)]
Notes = Annotated[str, Field(max_length=3000)]
Keywords = Annotated[str, Field(max_length=500)]


class Preferences(Input):
    disabled_agents: list[
        Literal[
            "career", "gate", "rbi", "research", "productivity", "developer", "email"
        ]
    ] = Field(default_factory=list, max_length=7)
    allow_model: bool = Field(default=True, strict=True)
    theme: Literal["dark", "light"] = "dark"
    exam_country: str = Field(default="IN", pattern=r"^[A-Z]{2}$")
    deadlines: bool = True
    approvals: bool = True
    target: int = Field(default=60, ge=1, le=1440)
    skills: Keywords = ""
    passages: int = Field(default=5, ge=1, le=5)


class JobData(Input):
    title: Title
    company: Name
    location: Name
    mode: Literal["Remote", "Hybrid", "On-site", "Unspecified"]
    experience: Literal["Fresher", "0–2 years", "2+ years", "Unspecified"]
    skills: Keywords = ""
    url: Link
    description: Notes = ""
    status: Stage = "Saved"
    notes: Notes = ""


class StudyData(Input):
    subject: Name
    title: Title
    day: date
    kind: Literal["Topic", "Study", "Revision", "Mock"]
    completed: bool = False
    minutes: int = Field(ge=0, le=1440)
    questions: int = Field(default=0, ge=0, le=10000)
    correct: int = Field(default=0, ge=0, le=10000)

    @model_validator(mode="after")
    def check_score(self) -> Self:
        if self.correct > self.questions or (
            self.completed and self.kind == "Mock" and not self.questions
        ):
            raise ValueError("Check the score")
        return self


class ExamSession(Input):
    day: date
    title: Title
    kind: Literal["Topic", "Study", "Revision", "Mock"]


class PreviousSlot(ExamSession):
    id: UUID
    minutes: int = Field(ge=0, le=1440)


class PlanRevision(Input):
    subject: Name
    slots: list[PreviousSlot] = Field(min_length=1, max_length=14)


class ExamPlan(Input):
    revision: PlanRevision | None = None
    exam: Annotated[str, Field(min_length=1, max_length=72)]
    minutes: int = Field(strict=True, ge=5, le=240)
    sessions: list[ExamSession] = Field(min_length=1, max_length=14)

    @model_validator(mode="after")
    def check_plan(self) -> Self:
        self.exam = " ".join(self.exam.split())
        days = [session.day for session in self.sessions]
        if not self.exam or days != sorted(set(days)):
            raise ValueError("Choose an exam and one session per day in date order.")
        return self


class SourceData(Input):
    title: Title
    category: Literal[
        "General",
        "Technology",
        "GATE",
        "Monetary policy",
        "RBI announcement",
        "Banking",
        "IMF",
        "World Bank",
        "Indian economy",
        "International finance",
    ]
    kind: Literal["Article", "Document", "Personal notes", "AI analysis"]
    source: Title
    url: Link | Literal[""] = ""
    published: date | None = None
    tags: Keywords = ""
    notes: Notes = ""
    saved: bool = True


class ProjectData(Input):
    title: Title
    stack: Keywords = ""
    url: Link | Literal[""] = ""
    documentation: Link | Literal[""] = ""
    progress: int = Field(ge=0, le=100)


class Identified(Output):
    id: UUID
    created_at: datetime


class JobView(Identified, JobData):
    pass


class StudyView(Identified, StudyData):
    test_time: str | None = Field(default=None, exclude_if=lambda value: value is None)


class SourceView(Identified, SourceData):
    pass


class ProjectView(Identified, ProjectData):
    pass


class Event(Identified):
    event: str
    target_id: UUID | None


class Report(Identified):
    title: str
    body: str


class Dashboard(Output):
    system: dict[str, object]
    github_connected: bool
    github_alerts: int
    workflow_alerts: int
    finance_alerts: int
    google: dict[str, object]
    today: date
    preferences: Preferences
    jobs: list[JobView]
    study: list[StudyView]
    sources: list[SourceView]
    projects: list[ProjectView]
    tasks: list[TaskView]
    approvals: list[ApprovalView]
    assistant_reviews: list[UUID]
    agents: list[AgentView]
    activity: list[Event]
    reports: list[Report]


def profile(db: DB, active: Active) -> UserProfile:
    return db.scalars(
        select(UserProfile).where(UserProfile.owner_id == active.owner_id)
    ).one()


@router.get("/audit", response_model=list[Event])
def history(
    db: DB, active: Active, offset: Annotated[int, Query(ge=0)] = 0
) -> list[AuditLog]:
    return list(
        db.scalars(
            select(AuditLog)
            .where(AuditLog.owner_id == active.owner_id)
            .order_by(AuditLog.created_at.desc(), AuditLog.id)
            .offset(offset)
            .limit(50)
        )
    )


T = TypeVar("T", bound=Owned)


@router.get("")
def overview(db: DB, active: Active) -> Dashboard:
    account = profile(db, active)

    def rows(model: type[T], limit: int | None = None) -> list[T]:
        return list(
            db.scalars(
                select(model)
                .where(model.owner_id == active.owner_id)
                .order_by(model.created_at.desc(), model.id)
                .limit(limit)
            )
        )

    return Dashboard.model_validate(
        dict(
            today=now().astimezone(ZoneInfo(account.timezone)).date(),
            preferences=account.preferences,
            system=summary(db, active.owner_id),
            jobs=list(
                db.scalars(
                    select(Opportunity)
                    .where(
                        Opportunity.owner_id == active.owner_id,
                        Opportunity.status != "Discovered",
                    )
                    .order_by(Opportunity.created_at.desc(), Opportunity.id)
                )
            ),
            study=rows(StudyEntry),
            sources=rows(Bookmark),
            projects=rows(Project),
            tasks=rows(Task),
            approvals=[approval_view(item) for item in rows(Approval)],
            assistant_reviews=list(
                db.scalars(
                    select(ChatRun.approval_id).where(
                        ChatRun.owner_id == active.owner_id,
                        ChatRun.approval_id.is_not(None),
                    )
                )
            ),
            agents=registry(db, active.owner_id),
            google=snapshot(db, active.owner_id),
            github_connected=bool(
                db.scalar(
                    select(Integration.id).where(
                        Integration.owner_id == active.owner_id,
                        Integration.provider == "github",
                    )
                )
            ),
            github_alerts=db.scalar(
                select(func.count(GitRecord.id)).where(
                    GitRecord.owner_id == active.owner_id, GitRecord.unread
                )
            ),
            workflow_alerts=db.scalar(
                select(func.count(WorkflowNotice.id)).where(
                    WorkflowNotice.owner_id == active.owner_id, WorkflowNotice.unread
                )
            ),
            finance_alerts=alert_count(
                db, active.owner_id, now().astimezone(ZoneInfo(account.timezone)).date()
            ),
            activity=history(db, active),
            reports=rows(ResearchReport, 10),
        )
    )


@router.put("/preferences")
def preferences(data: Preferences, db: DB, active: Active) -> Preferences:
    changes = data.model_dump(exclude_unset=True)
    permissions = {"disabled_agents", "allow_model"}
    if changes.keys() & permissions and changes.keys() - permissions:
        raise HTTPException(409, "Refresh and save permission changes separately.")
    row = db.scalars(
        select(UserProfile)
        .where(UserProfile.owner_id == active.owner_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    ).one()
    data = Preferences.model_validate({**row.preferences, **changes})
    row.preferences = data.model_dump()
    audit(db, active.owner_id, "preferences.updated")
    db.commit()
    return data


MODELS: dict[str, type[Owned]] = {
    "jobs": Opportunity,
    "study": StudyEntry,
    "sources": Bookmark,
    "projects": Project,
}


def lookup(db: DB, active: Active, model: type[T], item_id: UUID) -> T:
    item = db.scalar(
        select(model)
        .where(model.id == item_id, model.owner_id == active.owner_id)
        .with_for_update()
    )
    if not item:
        raise missing()
    return item


def save(
    db: DB, active: Active, model: type[T], data: Input, item_id: UUID | None
) -> T:
    if isinstance(data, JobData):
        existing = db.execute(
            select(Opportunity.id, Opportunity.url).where(
                Opportunity.owner_id == active.owner_id
            )
        )
        if any(
            key != item_id and canonical(url) == canonical(data.url)
            for key, url in existing
        ):
            raise HTTPException(409, "This listing already exists. Open it in Career.")
    if item_id is None:
        item = model(owner_id=active.owner_id, **data.model_dump())
        db.add(item)
    else:
        item = lookup(db, active, model, item_id)
        if isinstance(item, StudyEntry) and item.test_time:
            raise HTTPException(409, "Open this test to record results.")
        if (
            isinstance(item, Opportunity)
            and item.source_key
            and isinstance(data, JobData)
        ):
            if any(
                getattr(item, k) != v
                for k, v in data.model_dump().items()
                if k not in ("notes", "status")
            ):
                raise HTTPException(
                    409, "Board details are read-only. Edit the application in Career."
                )
        for name, value in data.model_dump().items():
            setattr(item, name, value)
    try:
        db.flush()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            409, "This record conflicts with an existing entry. Check the source link."
        ) from exc
    if isinstance(item, Opportunity):
        manual(db, item)
    action = "updated" if item_id else "created"
    audit(db, active.owner_id, f"{model.__tablename__}.{action}", item.id)
    db.commit()
    return item


@router.post("/jobs", response_model=JobView)
def create_job(data: JobData, db: DB, active: Active) -> Opportunity:
    return save(db, active, Opportunity, data, None)


@router.put("/jobs/{item_id}", response_model=JobView)
def update_job(data: JobData, db: DB, active: Active, item_id: UUID) -> Opportunity:
    return save(db, active, Opportunity, data, item_id)


@router.post("/exam-plans", response_model=list[StudyView], status_code=201)
def create_exam_plan(plan: ExamPlan, db: DB, active: Active) -> list[StudyEntry]:
    # Serialize concurrent plan imports for this owner, including retries.
    owner = active.owner_id
    zone = db.scalars(
        select(UserProfile.timezone)
        .where(UserProfile.owner_id == owner)
        .with_for_update()
    ).one()
    if plan.sessions[0].day < now().astimezone(ZoneInfo(zone)).date():
        raise HTTPException(422, "Choose today or a future start date.")
    subject = "Exam · " + plan.exam
    replaced: list[StudyEntry] = []
    if plan.revision:
        previous = plan.revision
        expected = {slot.id: slot for slot in previous.slots}
        if not previous.subject.startswith("Exam · ") or len(expected) != len(
            previous.slots
        ):
            raise HTTPException(422, "Select distinct study sessions in one exam.")
        replaced = list(
            db.scalars(
                select(StudyEntry)
                .where(
                    StudyEntry.owner_id == owner,
                    StudyEntry.subject == previous.subject,
                    StudyEntry.id.in_(expected.keys()),
                    StudyEntry.exam_paper.is_(None),
                )
                .order_by(StudyEntry.id)
                .with_for_update()
            )
        )
        if len(replaced) != len(expected):
            raise missing()
        for old in replaced:
            slot = expected[old.id]
            if (
                old.completed
                or old.questions
                or old.test_time is not None
                or (old.day, old.title, old.kind, old.minutes)
                != (slot.day, slot.title, slot.kind, slot.minutes)
            ):
                raise HTTPException(409, "The original plan changed. Reopen My plans.")
    conflict = db.scalar(
        select(StudyEntry.id)
        .where(
            StudyEntry.owner_id == owner,
            StudyEntry.subject == subject,
            StudyEntry.id.not_in([old.id for old in replaced]),
            StudyEntry.test_time.is_(None),
            StudyEntry.day.in_([slot.day for slot in plan.sessions]),
        )
        .limit(1)
    )
    if conflict:
        raise HTTPException(409, "This exam already has a session on a planned day.")
    entries = [
        StudyEntry(
            owner_id=owner,
            subject=subject,
            minutes=plan.minutes,
            completed=False,
            questions=0,
            correct=0,
            **slot.model_dump(),
        )
        for slot in plan.sessions
    ]
    for old in replaced:
        audit(db, owner, "study_entries.replaced", old.id)
        db.delete(old)
    db.add_all(entries)
    db.flush()
    for entry in entries:
        audit(db, owner, "study_entries.created", entry.id)
    db.commit()
    return entries


@router.post("/study", response_model=StudyView)
def create_study(data: StudyData, db: DB, active: Active) -> StudyEntry:
    return save_study(data, db, active, None)


@router.put("/study/{item_id}", response_model=StudyView)
def update_study(data: StudyData, db: DB, active: Active, item_id: UUID) -> StudyEntry:
    return save_study(data, db, active, item_id)


def save_study(
    data: StudyData, db: DB, active: Active, item_id: UUID | None
) -> StudyEntry:
    if (
        data.completed
        and data.day > now().astimezone(ZoneInfo(profile(db, active).timezone)).date()
    ):
        raise HTTPException(422, "A future session cannot be completed.")
    return save(db, active, StudyEntry, data, item_id)


@router.post("/sources", response_model=SourceView)
def create_bookmark(data: SourceData, db: DB, active: Active) -> Bookmark:
    return save(db, active, Bookmark, data, None)


@router.put("/sources/{item_id}", response_model=SourceView)
def update_bookmark(
    data: SourceData, db: DB, active: Active, item_id: UUID
) -> Bookmark:
    return save(db, active, Bookmark, data, item_id)


@router.post("/projects", response_model=ProjectView)
def create_project(data: ProjectData, db: DB, active: Active) -> Project:
    return save(db, active, Project, data, None)


@router.put("/projects/{item_id}", response_model=ProjectView)
def update_project(data: ProjectData, db: DB, active: Active, item_id: UUID) -> Project:
    return save(db, active, Project, data, item_id)


@router.delete("/{section}/{item_id}", status_code=204)
def remove(
    section: Literal["jobs", "study", "sources", "projects"],
    item_id: UUID,
    db: DB,
    active: Active,
) -> None:
    db.delete(lookup(db, active, MODELS[section], item_id))
    audit(db, active.owner_id, f"{MODELS[section].__tablename__}.deleted", item_id)
    db.commit()
