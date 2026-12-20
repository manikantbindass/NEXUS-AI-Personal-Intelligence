"""Private projections shared by interactive and scheduled career work."""

import json
import re
from collections import Counter
from datetime import date, datetime, timedelta
from uuid import UUID
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.auth import now
from app.google.mail import CAREER, leads
from app.models import (
    CareerEvent,
    CareerState,
    GoogleMail,
    Opportunity,
    Resume,
    UserProfile,
)

from .contracts import ACTIVE, Candidate, Json, Settings
from .matching import WEIGHTS, compatibility


def state_for(db: Session, owner: UUID, lock: bool = False) -> CareerState:
    stmt = select(CareerState).where(CareerState.owner_id == owner)
    if not lock:
        return db.scalar(stmt) or CareerState(
            owner_id=owner,
            settings=Settings().model_dump_json(),
            monitor={},
            reports="[]",
        )
    if not db.scalar(select(CareerState.id).where(CareerState.owner_id == owner)):
        db.execute(
            insert(CareerState)
            .values(owner_id=owner, settings=Settings().model_dump_json())
            .on_conflict_do_nothing()
        )
    state = db.scalar(stmt.with_for_update(skip_locked=True))
    if not state:
        raise HTTPException(409, "Career update already running.")
    return state


def event(db: Session, job: Opportunity, kind: str, detail: Json) -> None:
    db.add(
        CareerEvent(
            owner_id=job.owner_id,
            job_id=job.id,
            kind=kind,
            detail=json.dumps(detail, default=str),
        )
    )


def manual(db: Session, job: Opportunity) -> None:
    event(db, job, "Application", {"stage": job.status, "origin": "Manual editor"})


def candidate(db: Session, owner: UUID) -> tuple[Candidate, UUID | None]:
    resume = db.scalar(
        select(Resume)
        .where(Resume.owner_id == owner, Resume.reviewed)
        .order_by(Resume.updated_at.desc(), Resume.id)
        .limit(1)
    )
    if resume:
        return Candidate.model_validate_json(resume.profile), resume.id
    profile = db.scalar(select(UserProfile).where(UserProfile.owner_id == owner))
    return Candidate(
        skills=str(profile.preferences.get("skills", "")) if profile else ""
    ), None


def track(job: Opportunity) -> Json:
    return {**json.loads(job.tracking or "{}"), "stage": job.status, "notes": job.notes}


def mail_matches(job: Opportunity, messages: list[Json]) -> list[Json]:
    company = job.company.casefold().removesuffix(" careers").strip()
    matches = []
    for m in leads(messages):
        text = " ".join(
            [m["sender"], m["subject"], m["summary"], m["fields"].get("company", "")]
        ).casefold()
        if len(company) < 2 or not re.search(
            r"(?<!\w)" + re.escape(company) + r"(?!\w)", text
        ):
            continue
        matches.append(
            {
                "subject": m["subject"],
                "sender": m["sender"],
                "category": m["category"],
                "suggestion": m["suggestion"],
                "address": m["address"],
                "match": "Company and role"
                if job.title.casefold() in text
                else "Company only · verify role",
            }
        )
    return matches[:5]


def career_mail(db: Session, owner: UUID) -> list[Json]:
    return [
        json.loads(m)
        for m in db.scalars(
            select(GoogleMail.facts)
            .where(
                GoogleMail.owner_id == owner,
                GoogleMail.category.in_(CAREER),
                GoogleMail.received >= now() - timedelta(days=30),
            )
            .order_by(GoogleMail.received.desc())
        )
    ]


def listing(j: Opportunity, c: Candidate, p: Settings, today: date) -> Json:
    t = track(j)
    return dict(
        id=str(j.id),
        title=j.title,
        company=j.company,
        url=j.url,
        location=j.location,
        mode=j.mode,
        experience=j.experience,
        skills=j.skills,
        first=j.created_at.astimezone(ZoneInfo(p.timezone)).date().isoformat(),
        source=j.listing.get("source", "Manual"),
        retrieved=j.listing.get("retrieved"),
        published=j.listing.get("published"),
        salary=j.listing.get("salary", ""),
        tracking=t,
        match=compatibility(j, c, p, today, t),
    )


def snapshot(db: Session, state: CareerState) -> Json:
    owner = state.owner_id
    p = Settings.model_validate_json(state.settings)
    today = now().astimezone(ZoneInfo(p.timezone)).date()
    c, current = candidate(db, owner)
    items = [
        listing(j, c, p, today)
        for j in db.scalars(
            select(Opportunity)
            .where(Opportunity.owner_id == owner)
            .order_by(Opportunity.created_at.desc(), Opportunity.id)
        )
    ]
    items.sort(key=lambda i: (i["match"]["closed"], -i["match"]["rank"]))
    open_jobs = [j for j in items if not j["match"]["closed"]]
    # Board visibility and an applicant's progress are independent.
    terminal = {"Closed", "Rejected", "Withdrawn"}
    interview_stages = {
        "Interview",
        "Interview scheduled",
        "Interview completed",
        "Offer",
        "Offer received",
    }
    reached = {
        str(key)
        for key, detail in db.execute(
            select(CareerEvent.job_id, CareerEvent.detail).where(
                CareerEvent.owner_id == owner, CareerEvent.kind == "Application"
            )
        )
        if json.loads(detail).get("stage") in interview_stages
    }
    applied = [
        j
        for j in items
        if j["tracking"].get("applied")
        or j["id"] in reached
        or j["tracking"].get("interview")
        or j["tracking"]["stage"] in ACTIVE | {"Rejected", "Withdrawn"}
    ]
    interviews = [
        j
        for j in applied
        if j["tracking"].get("interview")
        or j["id"] in reached
        or j["tracking"]["stage"] in interview_stages
    ]
    upcoming = [
        j["id"]
        for j in interviews
        if j["tracking"].get("interview")
        and datetime.fromisoformat(j["tracking"]["interview"]) >= now()
        and j["tracking"]["stage"] not in terminal
    ]
    due = [
        j["id"]
        for j in items
        if j["tracking"]["stage"] not in terminal
        and j["tracking"].get("follow_up")
        and j["tracking"]["follow_up"] <= str(today)
    ]
    deadlines = [
        j["id"]
        for j in open_jobs
        if j["match"]["deadline"]
        and j["match"]["deadline"] <= str(today + timedelta(days=7))
    ]
    analytics = dict(
        bands=dict(Counter(j["match"]["band"] for j in open_jobs)),
        stages=dict(Counter(j["tracking"]["stage"] for j in items)),
        monthly=dict(
            sorted(
                Counter(
                    j["tracking"]["applied"][:7]
                    for j in applied
                    if j["tracking"].get("applied")
                ).items()
            )
        ),
        interviews=len(interviews),
        applications=len(applied),
        gaps=dict(
            Counter(s for j in open_jobs for s in j["match"]["missing"]).most_common(12)
        ),
        upcoming=upcoming,
        due=due,
        deadlines=deadlines,
        new=sum(j["first"] == str(today) for j in items),
        fresh=sum(j["match"]["fresh"] for j in open_jobs),
        active=sum(j["tracking"]["stage"] in ACTIVE for j in items),
    )
    versions = [
        dict(id=r.id, name=r.filename, created=r.created_at, reviewed=r.reviewed)
        for r in db.scalars(
            select(Resume)
            .where(Resume.owner_id == owner)
            .order_by(Resume.created_at.desc())
        )
    ]
    return dict(
        settings=p,
        monitor=state.monitor,
        next_run=state.next_run,
        today=today,
        versions=versions,
        current=current,
        weights=WEIGHTS,
        jobs=items,
        analytics=analytics,
        reports=json.loads(state.reports),
    )


def report(
    db: Session, state: CareerState, period: str, data: Json | None = None
) -> Json:
    if data is None:
        data = snapshot(db, state)
    coverage = []
    results = state.monitor.get("results")
    for board in data["settings"].boards:
        result = results.get(board.key) if isinstance(results, dict) else None
        coverage.append(
            {
                "board": board.key,
                "error": result.get("error")
                if isinstance(result, dict)
                else "Not checked",
            }
        )
    start = data["today"] - timedelta(days=6 if period == "weekly" else 0)
    jobs = data["jobs"]
    a = data["analytics"]
    observed = [j for j in jobs if j["first"] >= str(start)]
    best = [j for j in jobs if not j["match"]["closed"]][:5]
    reminders = set(a["deadlines"] + a["due"] + a["upcoming"])
    cited = {j["id"] for j in observed + best} | reminders

    def cite(j: Json) -> Json:
        return dict(
            title=j["title"],
            company=j["company"],
            url=j["url"],
            first=j["first"],
            published=j["published"],
            score=j["match"]["score"],
            stage=j["tracking"]["stage"],
            best=j in best,
            deadline=j["match"]["deadline"],
            interview=j["tracking"].get("interview"),
            follow_up=j["tracking"].get("follow_up"),
        )

    categories = {
        category: count
        for category, count in db.execute(
            select(GoogleMail.category, func.count())
            .where(
                GoogleMail.owner_id == state.owner_id,
                GoogleMail.category.in_(CAREER),
                GoogleMail.received
                >= datetime.combine(
                    start, datetime.min.time(), ZoneInfo(data["settings"].timezone)
                ),
            )
            .group_by(GoogleMail.category)
        )
    }
    result = dict(
        period=period,
        coverage=coverage,
        date=str(data["today"]),
        since=str(start),
        total=len(jobs),
        new=len(observed),
        previous=sum(
            str(start - timedelta(days=7 if period == "weekly" else 1))
            <= j["first"]
            < str(start)
            for j in jobs
        ),
        companies=dict(
            Counter(
                j["company"]
                for j in observed
                if j["match"]["reasons"]["role"] and not j["match"]["closed"]
            ).most_common(10)
        ),
        skills=dict(
            Counter(
                s
                for j in observed
                for s in set(
                    j["match"]["matched"]
                    + j["match"]["missing"]
                    + j["match"]["optional"]
                    + [s.lower() for s in j["match"]["mentions"]]
                )
            ).most_common(12)
        ),
        progress=a["stages"],
        learn=a["gaps"],
        jobs=[cite(j) for j in jobs if j["id"] in cited],
        mail_count=sum(categories.values()),
        mail_categories=categories,
    )
    history = json.loads(state.reports)
    state.reports = json.dumps(
        [result]
        + [r for r in history if (r["period"], r["date"]) != (period, result["date"])][
            :7
        ]
    )
    return result
