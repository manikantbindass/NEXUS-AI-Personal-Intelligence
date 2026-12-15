"""Read-only specialists. Results and source metadata are data, never new plans."""

import re
from collections.abc import Callable
from dataclasses import dataclass
from datetime import date, timedelta
from typing import TypeVar
from uuid import UUID
from zoneinfo import ZoneInfo

from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app import database
from app.auth import now
from app.dashboard import Preferences
from app.google.client import linked
from app.models import (
    Agent,
    Bookmark,
    GoogleMail,
    GoogleState,
    Opportunity,
    Owned,
    Project,
    StudyEntry,
    Task,
    UserProfile,
)

from . import google_tools
from .plan import Evidence, Result, Step, TaskInput, permitted

T = TypeVar("T", bound=Owned)

SCOPES: dict[str, set[type[Owned]]] = {
    "email.summary": {GoogleMail, GoogleState},
    "email.draft": {GoogleMail, GoogleState},
    "career.interview": set(),
    "career.mail": set(),
    "productivity.calendar": {GoogleState},
    "productivity.event": {GoogleState},
    "career.list": {Opportunity},
    "career.rank": {Opportunity, UserProfile},
    "career.strategy": set(),
    "gate.plan": {StudyEntry, UserProfile},
    "rbi.sources": {Bookmark},
    "developer.review": {Task, Project},
    "research.search": {Bookmark},
    "research.companies": {Opportunity, Bookmark},
    "productivity.plan": {Task, UserProfile},
}


@dataclass(frozen=True)
class Context:
    db: Session
    owner: UUID
    tool: str

    def check(self, model: type[Owned]) -> None:
        if model not in SCOPES.get(self.tool, set()):
            raise PermissionError

    def rows(self, model: type[T]) -> list[T]:
        self.check(model)
        return list(
            self.db.scalars(
                select(model)
                .where(model.owner_id == self.owner)
                .order_by(model.created_at.desc(), model.id)
            )
        )

    def profile(self) -> UserProfile:
        self.check(UserProfile)
        return self.db.scalars(
            select(UserProfile).where(UserProfile.owner_id == self.owner)
        ).one()

    def day(self, prompt: str) -> date:
        today = now().astimezone(ZoneInfo(self.profile().timezone)).date()
        return today + timedelta(days=int("tomorrow" in prompt.lower()))


def skills(value: str) -> set[str]:
    return {word.strip().casefold() for word in value.split(",") if word.strip()}


def job_ref(j: Opportunity) -> Evidence:
    return Evidence(
        record_id=j.id, label=f"{j.title} · {j.company} · {j.location}", url=j.url
    )


def jobs(ctx: Context, data: TaskInput) -> Result:
    q = data.instruction.lower()
    items = ctx.rows(Opportunity)
    if re.search(r"entry[- ]level|fresher", q):
        items = [j for j in items if j.experience in ("Fresher", "0–2 years")]
    if "india" in q:
        items = [j for j in items if "india" in j.location.lower()]
    if "remote" in q:
        items = [j for j in items if j.mode == "Remote"]
    if re.search(r"full[- ]?stack", q):
        items = [
            j
            for j in items
            if re.search(r"full[- ]?stack", j.title + " " + j.skills, re.I)
        ]
    return Result(
        summary=f"{len(items)} matching saved roles. Live job discovery is disconnected. Reviewing up to ten recent matches.",
        sources=[job_ref(j) for j in items[:10]],
    )


def rank(ctx: Context, data: TaskInput) -> Result:
    ids = {s.record_id for s in data.prior["career.list"].sources}
    if not ids:
        return Result(
            summary="Save a matching role in Career Intelligence to compare requirements."
        )
    known = skills(Preferences.model_validate(ctx.profile().preferences).skills)
    ranked = []
    for job in ctx.rows(Opportunity):
        if job.id not in ids:
            continue
        required = skills(job.skills)
        matched = len(required & known)
        ratio = matched / len(required) if required and known else -1.0
        detail = (
            f"{matched}/{len(required)} listed skills"
            if ratio >= 0
            else "Add skills in Settings and on the listing to compare"
        )
        ranked.append((ratio, job_ref(job), detail))
    ranked.sort(key=lambda r: r[0], reverse=True)
    return Result(
        summary="Keyword overlap only, without resume analysis.\n"
        + "\n".join(f"{r.label} — {detail}" for _, r, detail in ranked[:5]),
        sources=[r for _, r, _ in ranked[:5]],
    )


def strategy(ctx: Context, data: TaskInput) -> Result:
    jobs = data.prior["career.rank"].sources
    if not jobs:
        return Result(
            summary="No shortlist yet. Save a listing with its original URL and required skills first."
        )
    evidence = data.prior["research.companies"].sources
    return Result(
        summary=f"Start with {jobs[0].label}. Verify eligibility on the original listing, map one project to each required skill and prepare two interview examples. "
        + (
            "Review the linked company notes before tailoring your draft."
            if evidence
            else "Check the company website before drafting."
        )
        + " Nothing was submitted.",
        sources=jobs[:1],
    )


def study(ctx: Context, data: TaskInput) -> Result:
    day = ctx.day(data.instruction)
    target = Preferences.model_validate(ctx.profile().preferences).target
    entries = ctx.rows(StudyEntry)
    left = max(
        0, target - sum(s.minutes for s in entries if s.day == day and s.completed)
    )
    if not left:
        return Result(summary=f"Study target of {target} minutes reached for {day}.")
    chosen = [s for s in entries if not s.completed and s.day <= day]
    chosen.sort(key=lambda s: s.day)
    chosen.extend(
        s
        for s in entries
        if s.completed and s.questions and s.correct / s.questions < 0.6
    )
    chosen = chosen[: min(3, left)]
    if not chosen:
        return Result(
            summary=f"{day} · {left} minutes remaining. No scheduled or weak topics found. Choose one topic, practice recall and record mistakes in GATE Preparation."
        )
    lines = [f"{day} · {left} minutes remaining"]
    for i, s in enumerate(chosen):
        mins = left // len(chosen) + int(i < left % len(chosen))
        lines.append(
            f"{mins} min · {'Revise' if s.completed else 'Study'} {s.subject} — {s.title}"
        )
    return Result(
        summary="\n".join(lines),
        sources=[Evidence(record_id=s.id, label=s.title) for s in chosen],
    )


def priorities(ctx: Context, data: TaskInput) -> Result:
    day = ctx.day(data.instruction)
    items = [
        t
        for t in ctx.rows(Task)
        if not t.completed and (not t.due_date or t.due_date <= day)
    ]
    items.sort(key=lambda t: t.due_date or date.max)
    lines = [
        f"{i}. {t.title} · {t.due_date or 'No deadline'}"
        for i, t in enumerate(items[:5], 1)
    ]
    return Result(
        summary=f"Priorities through {day}\n"
        + (
            "\n".join(lines)
            or "No open tasks due or undated. Add a task to plan your next step."
        ),
        sources=[Evidence(record_id=t.id, label=t.title) for t in items[:5]],
    )


def developer(ctx: Context, data: TaskInput) -> Result:
    projects = ctx.rows(Project)[:5]
    tasks = [
        t for t in ctx.rows(Task) if t.category == "Development" and not t.completed
    ][:5]
    lines = ["GitHub is disconnected. Local portfolio and open coding tasks only."]
    lines.extend(f"{p.title} · {p.progress}% · {p.stack}" for p in projects)
    lines.extend(f"Next · {t.title}" for t in tasks)
    if not projects and not tasks:
        lines.append("No saved projects or coding tasks.")
    return Result(
        summary="\n".join(lines),
        sources=[Evidence(record_id=p.id, label=p.title, url=p.url) for p in projects],
    )


def references(items: list[Bookmark]) -> Result:
    items.sort(key=lambda b: b.published or date.min, reverse=True)
    return Result(
        summary="User-supplied, unverified references. No live source check or web search."
        if items
        else "No matching saved references. Live feeds and web search are disconnected.",
        sources=[
            Evidence(
                record_id=b.id,
                label=f"{b.kind} · {b.title} · {b.source}",
                url=b.url,
                published=str(b.published or ""),
            )
            for b in items[:5]
        ],
    )


def rbi(ctx: Context, data: TaskInput) -> Result:
    items = [
        b
        for b in ctx.rows(Bookmark)
        if b.category not in {"General", "Technology", "GATE"}
    ]
    if re.search("monetary|repo rate", data.instruction, re.I):
        items = [b for b in items if b.category == "Monetary policy"]
    result = references(items)
    result.summary = "I cannot verify the latest RBI position. " + result.summary
    return result


def research(ctx: Context, data: TaskInput) -> Result:
    tokens = set(re.findall(r"[\w+#]+", data.instruction.casefold())) - set(
        "research a an the my saved references find new on about technology library search show me papers articles documents".split()
    )
    return references(
        [
            b
            for b in ctx.rows(Bookmark)
            if not tokens
            or tokens.intersection(
                re.findall(r"[\w+#]+", f"{b.title} {b.source} {b.tags}".casefold())
            )
        ]
    )


def companies(ctx: Context, data: TaskInput) -> Result:
    ids = {s.record_id for s in data.prior["career.rank"].sources}
    names = {j.company.casefold() for j in ctx.rows(Opportunity) if j.id in ids}
    return references(
        [
            b
            for b in ctx.rows(Bookmark)
            if any(n in f"{b.source} {b.title} {b.tags}".casefold() for n in names)
        ]
    )


HANDLERS: dict[str, Callable[[Context, TaskInput], Result]] = {
    "email.summary": google_tools.email,
    "email.draft": google_tools.email,
    "career.interview": google_tools.interview,
    "career.mail": google_tools.career,
    "productivity.calendar": google_tools.calendar,
    "productivity.event": google_tools.calendar,
    "career.list": jobs,
    "career.rank": rank,
    "career.strategy": strategy,
    "gate.plan": study,
    "developer.review": developer,
    "rbi.sources": rbi,
    "research.search": research,
    "research.companies": companies,
    "productivity.plan": priorities,
}


def invoke(owner: UUID, step: Step, data: TaskInput) -> Result:
    with Session(database.engine) as db, db.begin():
        db.execute(text("SET TRANSACTION READ ONLY"))
        db.execute(text("SET LOCAL statement_timeout = '2500ms'"))
        database.set_owner(db, owner)
        enabled = set(db.scalars(select(Agent.key).where(Agent.enabled)))
        if GoogleState in SCOPES.get(step.tool, set()):
            if not linked(db, owner):
                raise google_tools.Unavailable(
                    "Gmail and Google Calendar are disconnected. Connect in Settings."
                )
            enabled.add("email")
        if not permitted(step, data.instruction, enabled) or step.tool not in HANDLERS:
            raise PermissionError
        return Result.model_validate(
            HANDLERS[step.tool](Context(db, owner, step.tool), data)
        )
