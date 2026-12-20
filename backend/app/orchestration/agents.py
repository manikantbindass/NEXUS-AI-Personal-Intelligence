"""Read-only specialists. Results and source metadata are data, never new plans."""

import json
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
from app.career import documents, practice, service
from app.career.contracts import Settings
from app.career.matching import compatibility
from app.dashboard import Preferences
from app.gate import learning
from app.gate import practice as gate_practice
from app.gate.contracts import Start
from app.google.client import linked
from app.models import (
    Agent,
    Bookmark,
    CareerState,
    FinancialRelease,
    GateProfile,
    GateSession,
    GitRecord,
    GitRepository,
    GoogleMail,
    GoogleState,
    KnowledgeChunk,
    KnowledgeCollection,
    KnowledgeDocument,
    Opportunity,
    Owned,
    Project,
    Resume,
    StudyEntry,
    Task,
    UserProfile,
)
from app.rbi import evidence as finance
from app.rbi.contracts import Practice

from . import google_tools
from .plan import Evidence, Result, Step, TaskInput, permitted

T = TypeVar("T", bound=Owned)

SCOPES: dict[str, set[type[Owned]]] = {
    "research.knowledge": {KnowledgeChunk, KnowledgeDocument, KnowledgeCollection},
    "email.summary": {GoogleMail, GoogleState},
    "email.draft": {GoogleMail, GoogleState},
    "career.interview": set(),
    "career.mail": set(),
    "productivity.calendar": {GoogleState},
    "productivity.event": {GoogleState},
    "career.list": {Opportunity},
    "career.rank": {Opportunity, UserProfile, CareerState, Resume},
    "career.resume": {Resume, UserProfile},
    "career.practice": {Opportunity},
    "career.strategy": set(),
    "gate.plan": {StudyEntry, UserProfile, GateProfile, GateSession},
    "rbi.sources": {Bookmark, FinancialRelease, UserProfile},
    "developer.review": {Task, Project, GitRepository, GitRecord},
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


def job_ref(j: Opportunity) -> Evidence:
    return Evidence(
        record_id=j.id, label=f"{j.title} · {j.company} · {j.location}", url=j.url
    )


def jobs(ctx: Context, data: TaskInput) -> Result:
    q = data.instruction.lower()
    items = [
        j
        for j in ctx.rows(Opportunity)
        if not j.listing.get("closed")
        and j.status not in ("Closed", "Rejected", "Withdrawn")
    ]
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
        summary=f"{len(items)} matching roles from the local tracker and synced boards. Open Career to refresh sources. Reviewing ten recent matches at most.",
        sources=[job_ref(j) for j in items[:10]],
    )


def rank(ctx: Context, data: TaskInput) -> Result:
    ids = {s.record_id for s in data.prior["career.list"].sources}
    if not ids:
        return Result(
            summary="Save a matching role in Career Intelligence to compare requirements."
        )
    for model in (UserProfile, Resume, CareerState):
        ctx.check(model)
    c, version = service.candidate(ctx.db, ctx.owner)
    p = Settings.model_validate_json(service.state_for(ctx.db, ctx.owner).settings)
    today = now().astimezone(ZoneInfo(p.timezone)).date()
    ranked = []
    for job in ctx.rows(Opportunity):
        if job.id in ids:
            m = compatibility(job, c, p, today, service.track(job))
            if not m["closed"]:
                ranked.append(
                    (
                        m["rank"],
                        job_ref(job),
                        f"{m['score']}/100 · {m['band']} · {len(m['missing'])} required gaps · {m['tip']}",
                    )
                )
    ranked.sort(key=lambda r: r[0], reverse=True)
    return Result(
        summary=("Reviewed resume" if version else "Settings skills only")
        + " · weighted fit, ranked with preferences and freshness.\n"
        + "\n".join(f"{r.label} — {detail}" for _, r, detail in ranked[:5]),
        sources=[r for _, r, _ in ranked[:5]],
    )


def resume(ctx: Context, data: TaskInput) -> Result:
    ctx.check(Resume)
    ctx.check(UserProfile)
    c, version = service.candidate(ctx.db, ctx.owner)
    if not version:
        raise google_tools.Unavailable(
            "Upload and confirm a resume version in Career first."
        )
    return Result(
        summary="Reviewed resume · "
        + (", ".join(documents.gaps(c)) or "All tracked sections present.")
        + " Check the Career match breakdown before applying."
    )


def practice_plan(ctx: Context, data: TaskInput) -> Result:
    ranked = data.prior["career.rank"].sources
    if not ranked:
        return Result(summary="Choose a role for interview practice in Career.")
    job = next(j for j in ctx.rows(Opportunity) if j.id == ranked[0].record_id)
    return Result(
        summary="Practice only · "
        + job.title
        + "\n"
        + "\n".join(q["question"] for q in practice.bank(job))
        + "\nOpen Interview practice for examples and feedback.",
        sources=ranked[:1],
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
    ctx.check(GateProfile)
    ctx.check(GateSession)
    ctx.check(StudyEntry)
    row = learning.current(ctx.db, ctx.owner)
    if row:
        return gate_coach(ctx, row, data, day)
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


def gate_coach(ctx: Context, row: GateProfile, data: TaskInput, day: date) -> Result:
    text = data.instruction.casefold()
    snapshot = learning.analysis(ctx.db, row, day)
    items = snapshot["items"]
    p = snapshot["p"]
    topic = next((t["topic"] for t in items if t["topic"].lower() in text), None)
    source = Evidence(record_id=row.id, label=f"GATE {row.paper} · {row.year}")
    if "explain" in text:
        chat = json.loads(row.progress).get("chat", [])
        topic = topic or (chat[-1]["topic"] if chat else None)
        if not topic:
            return Result(
                summary="Choose a topic in GATE Tutor first, or include its name."
            )
        source.url = next((t["url"] for t in items if t["topic"] == topic), "")
        return Result(
            summary=f"Local lesson · {topic}\n"
            + gate_practice.explain(
                topic, "Beginner" if "beginning" in text else p.level, text
            ),
            sources=[source],
        )
    if "formula" in text:
        lines = [
            t["topic"] + " · " + gate_practice.LESSONS[t["topic"]].formula
            for t in items
            if t["tutor"] and (t["priority"] >= 3 or t["topic"] == topic)
        ]
        return Result(
            summary="\n".join(lines[:10])
            or "No formulas flagged yet. Rate recall in GATE → Syllabus.",
            sources=[source],
        )
    if "weak" in text:
        subjects = sorted(
            (s["accuracy"], name)
            for name, s in snapshot["subjects"].items()
            if s["attempted"]
        )
        return Result(
            summary="\n".join(
                f"{name} · {a}% correct on attempted items" for a, name in subjects[:5]
            )
            or "No scored attempts yet.",
            sources=[source],
        )
    if "mock" in text:
        test = next((e for e in snapshot["exams"] if e["mode"] != "Practice"), None)
        if not test:
            return Result(summary="No submitted GATE mock yet.")
        result = test["result"]
        weak = [k for k, v in test["topics"].items() if v["wrong"] or v["skipped"]]
        return Result(
            summary=f"Latest mock · {result['score']}/{result['maximum']} · {result['wrong']} incorrect · {result['skipped']} skipped · {result['average']} s per item. Revisit "
            + (", ".join(weak[:5]) or "the slowest questions."),
            sources=[source],
        )
    if re.search("practice questions|test me|pyq|previous.year", text):
        missed = "wrong" in text or "mistake" in text
        yesterday = "yesterday" in text
        n = re.search(r"\b(\d{1,3})\b", text)
        count = min(65, max(1, int(n[1]))) if n else 5
        level = next(
            (level for level in gate_practice.LEVELS if level.lower() in text),
            p.difficulty,
        )
        pool = "Official" if "pyq" in text or "previous" in text else "Generated"
        if missed:
            solved = set(json.loads(row.progress).get("resolve", []))
            errors = {
                q["key"]
                for e in snapshot["exams"]
                if not yesterday or e["day"] == str(day - timedelta(days=1))
                for q in e["questions"]
                if q["outcome"] == "Incorrect"
                and q["key"] not in solved
                and (not topic or q["topic"] == topic)
            }
            if not errors:
                return Result(summary="No unresolved errors for that time window.")
            count = min(count, len(errors))
            pool = "Yesterday" if yesterday else "Mistakes"
        if pool == "Official" and p.paper not in ("CS", "DA"):
            return Result(summary="No indexed official paper for this profile.")
        req = Start.model_validate(
            dict(
                source=pool,
                count=count,
                minutes=count * 3,
                topics=[topic] if topic else [],
                difficulty=level if pool == "Generated" else None,
                hints=True,
            )
        )
        return Result(
            summary=f"{pool} · {count} questions · {level if pool == 'Generated' else 'original difficulty'} · {count * 3} minutes. Start when ready.",
            practice=req,
            sources=[source],
        )
    weekly = bool(re.search("week|seven|7 days", text))
    plans = learning.schedule(
        snapshot, topic, 7 if weekly else 1, revision="revision" in text
    )
    return Result(
        summary=(
            "\n".join(f"{s['day']} · {s['minutes']} min · {s['title']}" for s in plans)[
                :5900
            ]
            or "No remaining study slots. Check availability, planned sessions and exam date."
        ),
        sources=[source],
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
    repos = ctx.rows(GitRepository)
    selected = [
        r for r in repos if r.name.casefold() in data.instruction.casefold()
    ] or repos[:5]
    ctx.check(GitRecord)
    lines = [
        "Selected GitHub snapshots"
        if selected
        else "GitHub disconnected or no repository selected. Local portfolio and open coding tasks only."
    ]
    lines.extend(f"{p.title} · {p.progress}% · {p.stack}" for p in projects)
    lines.extend(f"Next · {t.title}" for t in tasks)
    if not projects and not tasks and not selected:
        lines.append("No saved projects or coding tasks.")
    return Result(
        summary="\n".join(lines),
        sources=[Evidence(record_id=p.id, label=p.title, url=p.url) for p in projects]
        + [Evidence(record_id=r.id, label="Selected repository") for r in selected[:5]],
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
    ctx.check(FinancialRelease)
    day = ctx.day("")
    text = data.instruction.lower()
    period = (
        "daily"
        if "today" in text
        else "weekly"
        if "week" in text
        else "monthly"
        if "month" in text
        else ""
    )
    rows = finance.select_rows(finance.records(ctx.db, ctx.owner), day, period)
    terms = next(
        (
            v
            for pattern, v in [
                ("world economic outlook", "world economic outlook"),
                ("imf", "imf"),
                ("world bank", "world bank"),
                ("slr", "slr|statutory liquidity"),
                ("cpi", "cpi|consumer price"),
                ("wpi", "wpi|wholesale price"),
                ("union budget", "union budget"),
                ("economic survey", "economic survey"),
                ("repo rate|monetary policy|mpc", "monetary policy|mpc|repo rate"),
                ("crr", "crr|cash reserve"),
                ("gdp", "gdp"),
                ("cbdc|upi", "cbdc|upi|digital rupee"),
                ("circular", "circular"),
                ("financial inclusion", "financial inclusion"),
                ("banking", "banking|banks?"),
            ]
            if re.search(pattern, text)
        ),
        None,
    )
    if "rbi" in text and re.search(r"circular|policy|mpc|notification|repo rate", text):
        rows = [
            x
            for x in rows
            if x["institution"].lower() in ("rbi", "reserve bank of india")
        ]
    if terms:
        rows = [
            x
            for x in rows
            if re.search(
                terms,
                " ".join(
                    [
                        x[k]
                        for k in (
                            "title",
                            "institution",
                            "category",
                            "topic",
                            "summary",
                            "tags",
                        )
                    ]
                    + [finance.numbers(x)]
                ),
                re.I,
            )
        ]
    if rows:
        rows = (
            finance.relevant(rows, text)
            if "latest" not in text
            else sorted(rows, key=lambda x: x["provider"] == "manual")
        )
        picked = rows[:5]
        lines = ["Saved evidence only. Check the original for later changes."]
        for i, x in enumerate(picked, 1):
            lines.append(
                f"[{i}] {x['institution']} · {x['published'] or x['revision']} · {x['origin']} · {x['title'][:150]}\n{x['summary'][:235]} "
                + ("" if "compare" in text else finance.numbers(x)[:340])
            )
            if x["rationale"]:
                lines.append(x["rationale"][:150])
            if x["changes"]:
                lines.append("Changed fields · " + ", ".join(x["changes"])[:240])
        if re.search("compare|rate|monetary|crr|slr|mpc", text):
            lines.extend(
                finance.comparisons(
                    picked, "GDP growth" if "gdp" in text else None, include_single=True
                )[:12]
            )
        lines.extend(finance.conflicts(picked)[:2])
        lines.append("NEXUS interpretation [1] · " + finance.interpretation(picked[0]))
        if "descriptive" in text:
            lines.append(
                "NEXUS answer outline [1] · Start with the issuer and reference period. Use the evidence above to establish scope. Explain one transmission channel and close with the limitation."
            )
        req = None
        if re.search(
            r"mcq|msq|practice questions|descriptive|essay|precis|test me", text
        ):
            mode = next(
                (
                    v
                    for v in ["Descriptive", "Essay", "Precis", "MSQ"]
                    if v.lower() in text
                ),
                "MCQ",
            )
            count = re.search(r"\b(\d{1,2})\b", text)
            req = Practice.model_validate(
                dict(
                    mode=mode,
                    topic=picked[0]["topic"] if terms else None,
                    weekly=period == "weekly",
                    count=min(20, max(1, int(count[1]))) if count else 1,
                    release_id=picked[0]["id"]
                    if mode in ("Descriptive", "Essay", "Precis")
                    else None,
                )
            )
            lines.append(
                f"Practice proposal · {req.count} {mode}. Starts only if enough eligible evidence is available."
            )
        return Result(
            summary="\n".join(lines)[:6000],
            finance=req,
            sources=[
                Evidence(
                    record_id=x["id"],
                    label=x["title"],
                    url=x["url"],
                    published=x["published"] or "",
                )
                for x in picked
            ],
        )
    items = [
        b
        for b in ctx.rows(Bookmark)
        if b.category not in {"General", "Technology", "GATE"}
    ]
    if re.search("monetary|repo rate", data.instruction, re.I):
        items = [b for b in items if b.category == "Monetary policy"]
    result = references(items)
    result.summary = (
        "No matching monitored evidence. Open RBI Intelligence to check sources or load historical material. I cannot verify the latest RBI position. "
        + result.summary
    )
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


def knowledge(ctx: Context, data: TaskInput) -> Result:
    from app.knowledge.retrieval import Question, scoped_prompt, search

    ctx.check(KnowledgeDocument)
    ctx.check(KnowledgeChunk)
    question, name = scoped_prompt(data.instruction)
    collection = None
    if name is not None:
        matches = [
            c.id
            for c in ctx.rows(KnowledgeCollection)
            if c.name.casefold() == name.casefold()
        ]
        if len(matches) != 1:
            return Result(
                summary="Choose an existing, unambiguous knowledge collection."
            )
        collection = matches[0]
    result = search(
        ctx.db, ctx.owner, Question(question=question, collection=collection, top_k=4)
    )
    # Resolve text only at display time. No private spans in chat history.
    return Result(
        summary="Private knowledge passages" if result.citations else result.answer,
        sources=[
            Evidence(record_id=c.chunk, document_id=c.document, label="Private passage")
            for c in result.citations
        ],
    )


HANDLERS: dict[str, Callable[[Context, TaskInput], Result]] = {
    "research.knowledge": knowledge,
    "email.summary": google_tools.email,
    "email.draft": google_tools.email,
    "career.interview": google_tools.interview,
    "career.mail": google_tools.career,
    "productivity.calendar": google_tools.calendar,
    "productivity.event": google_tools.calendar,
    "career.list": jobs,
    "career.rank": rank,
    "career.resume": resume,
    "career.practice": practice_plan,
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
        from app.access import disabled

        enabled -= disabled(db, owner)
        if not permitted(step, data.instruction, enabled) or step.tool not in HANDLERS:
            raise PermissionError
        return Result.model_validate(
            HANDLERS[step.tool](Context(db, owner, step.tool), data)
        )
