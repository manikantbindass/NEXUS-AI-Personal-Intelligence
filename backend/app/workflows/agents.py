"""Scheduled read adapters. Only the coordinator selects tools and dependencies."""

import json
import re
from collections import Counter
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from typing import Any
from uuid import UUID
from zoneinfo import ZoneInfo

from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app import database
from app.auth import now
from app.career import discovery, service, sources
from app.career.contracts import Settings
from app.career.matching import compatibility
from app.models import Agent, GitRecord, GitRepository, Opportunity, StudyEntry, Task
from app.orchestration import agents
from app.orchestration.google_tools import Unavailable
from app.orchestration.plan import TOOLS, Result, Step, TaskInput

from .contracts import Node


@dataclass
class Output:
    result: Result
    boards: dict[str, list[dict[str, Any]]] = field(default_factory=dict)
    available: bool = True


def unavailable(message: str) -> Output:
    return Output(Result(summary=message), available=False)


def career(db: Session, owner: UUID, node: Node, seen: list[str]) -> Output:
    state = service.state_for(db, owner)
    settings = Settings.model_validate_json(state.settings)
    if node.tool == "career.discover":
        if not settings.boards:
            return unavailable(
                "No job boards configured. Using saved opportunities only."
            )
        last = state.monitor.get("attempted")
        if last and (now() - datetime.fromisoformat(str(last))).total_seconds() < 300:
            return Output(
                Result(
                    summary="A board check was attempted within five minutes. Using saved openings."
                )
            )
        boards = {b.key: sources.fetch(b) for b in settings.boards}
        return Output(
            Result(summary=f"Checked {len(boards)} configured job boards."), boards
        )
    jobs = list(
        db.scalars(
            select(Opportunity)
            .where(
                Opportunity.owner_id == owner,
                Opportunity.status.notin_(["Rejected", "Closed", "Withdrawn"]),
            )
            .order_by(Opportunity.created_at.desc())
            .limit(500)
        )
    )
    jobs = [j for j in jobs if not j.listing.get("closed")]
    if node.tool == "career.trends":
        cutoff = now() - timedelta(days=7)
        recent = [j for j in jobs if j.created_at >= cutoff]
        older = sum(cutoff - timedelta(days=7) <= j.created_at < cutoff for j in jobs)
        skills = Counter(
            s.strip().lower() for j in recent for s in j.skills.split(",") if s.strip()
        )
        return Output(
            Result(
                summary=f"Open roles added to your tracker · {len(recent)} this week, {older} in the preceding seven days. Local sample only.\n"
                + ", ".join(f"{s} ({n})" for s, n in skills.most_common(6))
            )
        )
    if "week" not in node.prompt.lower():
        jobs = [j for j in jobs if str(j.id) not in seen]
    person, resume = service.candidate(db, owner)
    today = now().astimezone(ZoneInfo(settings.timezone)).date()

    fits = {
        j.id: compatibility(j, person, settings, today, service.track(j)) for j in jobs
    }
    jobs = [j for j in jobs if not fits[j.id]["closed"]]

    def score(j: Opportunity) -> tuple[bool, bool, float]:
        fit = fits[j.id]
        junior = j.experience in ("Fresher", "0–2 years") or bool(
            re.search(r"entry.level|junior|fresher", j.title, re.I)
        )
        tech = bool(
            re.search(
                r"front.?end|back.?end|full.?stack|api|security|\b(ai|rag|llm)\b",
                j.title + " " + j.skills,
                re.I,
            )
        )
        return junior, tech, float(fit["rank"])

    jobs.sort(key=score, reverse=True)
    gaps = Counter(str(skill) for j in jobs[:5] for skill in fits[j.id]["missing"])
    suggestion = (
        (
            "\nSkills missing from your profile for these roles · "
            + ", ".join(skill for skill, _ in gaps.most_common(6))
            + ". Practice the most common gap in a small project."
        )
        if gaps
        else ""
    )
    return Output(
        Result(
            summary=f"{len(jobs)} matching unreported or weekly openings. Prioritized by early-career status, technical focus and fit. "
            + ("Reviewed resume." if resume else "Profile skills only.")
            + suggestion[:500],
            sources=[agents.job_ref(j) for j in jobs[:5]],
        )
    )


def commit_boards(db: Session, owner: UUID, out: Output) -> None:
    from app.access import disabled

    if "career" in disabled(db, owner):
        raise PermissionError
    state = service.state_for(db, owner, True)
    boards = Settings.model_validate_json(state.settings).boards
    if {b.key for b in boards} != set(out.boards):
        raise ValueError("Configuration changed")
    total = 0
    for b in boards:
        total += discovery.ingest(db, owner, b, out.boards[b.key])["new"]
    state.monitor = {**state.monitor, "attempted": now().isoformat()}
    out.result.summary += f" {total} new opportunities stored."


def progress(db: Session, owner: UUID, node: Node, zone: str) -> Result:
    today = now().astimezone(ZoneInfo(zone)).date()
    days = 7 if "week" in node.prompt or node.tool == "rbi.study" else 1
    first = today - timedelta(days=days - 1)
    study = list(
        db.scalars(
            select(StudyEntry).where(
                StudyEntry.owner_id == owner, StudyEntry.day.between(first, today)
            )
        )
    )
    if node.tool == "rbi.study":
        study = [s for s in study if s.subject.startswith("RBI")]
    done = [s for s in study if s.completed]
    weak = list(
        dict.fromkeys(
            s.subject for s in done if s.questions and s.correct * 5 < s.questions * 3
        )
    )
    pending = [s.title for s in study if not s.completed]
    lines = [
        f"{first} to {today} · "
        + (
            f"{len(done)} completed entries, {sum(s.minutes for s in done)} minutes on {len({s.day for s in done})} study days."
            if done
            else "No completed study entries recorded."
        )
    ]
    if weak:
        lines.append("Revise topics below 60% accuracy · " + ", ".join(weak[:6]))
    if pending:
        lines.append("Pending study · " + ", ".join(pending[:5]))
    if node.tool == "productivity.summary":
        tasks = list(
            db.scalars(
                select(Task)
                .where(Task.owner_id == owner)
                .order_by(Task.due_date.asc().nullslast())
            )
        )
        complete = [
            t
            for t in tasks
            if t.completed
            and first <= t.updated_at.astimezone(ZoneInfo(zone)).date() <= today
        ]
        remaining = [t for t in tasks if not t.completed]
        lines.append(
            f"{len(complete)} completed tasks updated in period · "
            + ", ".join(t.title for t in complete[:5])
        )
        lines.append(
            f"{len(remaining)} unfinished · "
            + ", ".join(t.title for t in remaining[:5])
        )
        if remaining:
            lines.append(
                "Start with "
                + remaining[0].title
                + ". Check your calendar before choosing a time."
            )
    return Result(summary="\n".join(lines)[:5500])


def execute(
    owner: UUID, node: Node, prior: dict[str, Result], seen: list[str], zone: str
) -> Output:
    tool = node.tool
    if tool in ("condition", "notify"):
        return Output(
            Result(
                summary="Evidence found."
                if tool == "condition"
                else "Report update recorded."
            )
        )
    spec = TOOLS.get(tool)
    agent = tool.split(".")[0]
    with Session(database.engine) as db, db.begin():
        db.execute(text("SET TRANSACTION READ ONLY"))
        db.execute(text("SET LOCAL statement_timeout = '3000ms'"))
        database.set_owner(db, owner)
        if tool in (
            "career.discover",
            "career.list",
            "career.trends",
            "rbi.study",
            "productivity.summary",
        ):
            from app.access import disabled

            if agent in disabled(db, owner) or not db.scalar(
                select(Agent.enabled).where(Agent.key == agent)
            ):
                raise PermissionError
            if agent == "career":
                return career(db, owner, node, seen)
            return Output(progress(db, owner, node, zone))
    if not spec:
        raise PermissionError
    try:
        result = agents.invoke(
            owner,
            Step(tool=tool, agent=spec.agent, description=spec.description),
            TaskInput(instruction=node.prompt.strip() or spec.description, prior=prior),
        )
    except Unavailable:
        return unavailable(
            "Source unavailable. Check the integration and its last sync."
        )
    if tool == "email.summary":
        result = Result(
            summary=result.summary.split("\n")[0].replace(" (up to 10 shown)", "")
            + "\nOpen Inbox to review matching messages."
        )
    if tool == "productivity.calendar":
        lines = result.summary.splitlines()
        result = Result(
            summary="\n".join(
                [lines[0]]
                + [
                    line.split(" · ")[0]
                    + (" · conflict" if "(conflict)" in line else "")
                    for line in lines[1:]
                ]
            )
        )
    if tool == "developer.review":
        with Session(database.engine) as db:
            database.set_owner(db, owner)
            lines = result.summary.splitlines()[1:]
            has_repo = False
            refs = []
            for source in result.sources:
                if source.label != "Selected repository":
                    refs.append(source)
                    continue
                repo = db.scalar(
                    select(GitRepository).where(
                        GitRepository.id == source.record_id,
                        GitRepository.owner_id == owner,
                    )
                )
                if not repo:
                    continue
                has_repo = True
                source.label = repo.name
                source.url = "https://github.com/" + repo.name
                refs.append(source)
                records = list(
                    db.scalars(
                        select(GitRecord)
                        .where(
                            GitRecord.owner_id == owner,
                            GitRecord.repository == repo.id,
                            GitRecord.kind.in_(["snapshot", "issue"]),
                        )
                        .order_by(GitRecord.created_at.desc())
                    )
                )
                snap = next(
                    (json.loads(r.payload) for r in records if r.kind == "snapshot"),
                    None,
                )
                if not snap:
                    lines.append(repo.name + " · No synced data.")
                    continue
                lines.append(
                    f"{repo.name} · saved {repo.synced} · {repo.phase} · last push {snap['activity']} · {repo.blocker or snap['roadmap'][0]}"
                )
                issues = [json.loads(r.payload) for r in records if r.kind == "issue"]
                if issues:
                    lines.append(
                        "Contribution candidates · "
                        + ", ".join(f"#{i['number']} {i['title']}" for i in issues[:2])
                    )
            if not has_repo:
                lines.append(
                    "No selected GitHub evidence. Check Developer Intelligence."
                )
            lines.append(
                "Learning suggestion · reproduce a documented example and test one edge case."
            )
            result = Result(summary="\n".join(lines)[:5900], sources=refs)
    return Output(result)
