"""Learning state belongs to one owner, paper and year."""

import json
from collections import defaultdict
from datetime import date, timedelta
from uuid import UUID
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import GateMaterial, GateProfile, GateSession, StudyEntry, UserProfile

from . import catalog
from .contracts import Json, Profile
from .practice import LESSONS


def current(db: Session, owner: UUID, lock: bool = False) -> GateProfile | None:
    stmt = select(GateProfile).where(GateProfile.owner_id == owner, GateProfile.active)
    return db.scalar(stmt.with_for_update() if lock else stmt)


def zone(db: Session, owner: UUID) -> ZoneInfo:
    return ZoneInfo(
        db.scalar(select(UserProfile.timezone).where(UserProfile.owner_id == owner))
        or "Asia/Kolkata"
    )


def materials(db: Session, row: GateProfile, kind: str) -> list[Json]:
    return [
        {**json.loads(r.body), "id": str(r.id)}
        for r in db.scalars(
            select(GateMaterial)
            .where(
                GateMaterial.owner_id == row.owner_id,
                GateMaterial.profile_id == row.id,
                GateMaterial.kind == kind,
            )
            .order_by(GateMaterial.created_at.desc())
        )
    ]


def topics(p: Profile, state: Json) -> list[Json]:
    return [
        {
            **t,
            "tutor": t["topic"] in LESSONS and t["official"],
            **state.get("topics", {}).get(t["topic"], {}),
        }
        for t in catalog.syllabus(p) + state.get("manual", [])
    ]


def valid_topic(row: GateProfile, topic: str) -> Json:
    for t in topics(
        Profile.model_validate_json(row.settings), json.loads(row.progress)
    ):
        if t["topic"] == topic:
            return t
    raise HTTPException(422, "Choose a topic in the active syllabus.")


def review(
    db: Session,
    row: GateProfile,
    p: Profile,
    state: Json,
    topic: str,
    day: date,
    remembered: bool,
    explicit: bool,
) -> None:
    item = state.setdefault("topics", {}).setdefault(topic, {})
    index = min(item.get("step", -1) + 1, len(p.intervals) - 1) if remembered else 0
    due = day + timedelta(days=p.intervals[index])
    item.update(
        step=index,
        last=day.isoformat(),
        next=due.isoformat(),
        reviews=item.get("reviews", 0) + 1,
        recalls=item.get("recalls", 0) + int(remembered),
    )
    prev = None
    if item.get("task"):
        prev = db.scalar(
            select(StudyEntry).where(
                StudyEntry.owner_id == row.owner_id, StudyEntry.id == UUID(item["task"])
            )
        )
        if prev and prev.kind == "Revision" and not prev.completed:
            if explicit:
                prev.completed = True
                prev.day = day
                prev.minutes = 0
            else:
                prev.day = due if prev.day <= day else min(prev.day, due)
                item["next"] = str(prev.day)
                return
    task = StudyEntry(
        owner_id=row.owner_id,
        day=due,
        subject=f"GATE {p.paper} {p.year}",
        kind="Revision",
        title="Recall · " + topic,
        questions=0,
        correct=0,
        minutes=0,
        completed=False,
    )
    db.add(task)
    db.flush()
    item["task"] = str(task.id)


def stats(rows: list[Json]) -> Json:
    attempted = sum(q["outcome"] != "Skipped" for q in rows)
    correct = sum(q["outcome"] == "Correct" for q in rows)
    seconds = sum(q["seconds"] for q in rows)
    return dict(
        count=len(rows),
        attempted=attempted,
        correct=correct,
        wrong=attempted - correct,
        skipped=len(rows) - attempted,
        accuracy=round(100 * correct / attempted, 1) if attempted else None,
        seconds=seconds,
        average=round(seconds / len(rows), 1) if rows else 0,
        score=round(sum(q["thirds"] for q in rows) / 3, 2),
        maximum=sum(q["marks"] for q in rows),
    )


def groups(rows: list[Json], key: str) -> dict[str, Json]:
    buckets: dict[str, list[Json]] = defaultdict(list)
    for q in rows:
        buckets[q[key]].append(q)
    return {name: stats(values) for name, values in buckets.items()}


def sessions(db: Session, row: GateProfile) -> list[Json]:
    return [
        {"id": str(i.id), **json.loads(i.payload)}
        for i in db.scalars(
            select(GateSession)
            .where(
                GateSession.owner_id == row.owner_id,
                GateSession.profile_id == row.id,
                GateSession.finished.is_not(None),
            )
            .order_by(GateSession.finished.desc())
        )
    ]


def analysis(db: Session, row: GateProfile, day: date) -> Json:
    p = Profile.model_validate_json(row.settings)
    state = json.loads(row.progress)
    items = topics(p, state)
    exams = sessions(db, row)
    all_q = [q for e in exams for q in reversed(e["questions"])]
    perf = groups(all_q, "topic")
    entries = list(
        db.scalars(select(StudyEntry).where(StudyEntry.owner_id == row.owner_id))
    )
    reminders = {
        str(e.id): str(e.day)
        for e in entries
        if e.kind == "Revision" and not e.completed
    }
    for t in items:
        if "task" in t:
            task = t.pop("task")
            if task in reminders:
                t["next"] = reminders[task]
            else:
                t.pop("next", None)
        key = t["topic"]
        st = perf.get(key, stats([]))
        recent = [
            q["outcome"] == "Correct"
            for q in all_q
            if q["topic"] == key and q["outcome"] != "Skipped"
        ][:6]
        signals = []
        if st["wrong"] >= 2 and sum(not v for v in recent) >= 2:
            signals.append("Repeated errors")
        if st["average"] > 180:
            signals.append("Slow")
        if t.get("confidence", 3) < 3:
            signals.append("Low confidence")
        if t.get("challenge") in ("Difficult", "Advanced"):
            signals.append("Challenging")
        if t.get("next", "9999") <= str(day):
            signals.append("Due")
        if len(recent) >= 4 and all(recent[:2]) and not all(recent[2:]):
            signals.append("Improving")
        if len(recent) >= 3 and all(recent[:3]):
            signals.append("Strong")
        if st["skipped"] and not st["attempted"]:
            signals.append("Unanswered")
        text = (key + " " + t["subject"] + " " + t["unit"]).lower()

        def listed(value: str, text: str = text) -> bool:
            return any(s.strip().lower() in text for s in value.split(",") if s.strip())

        weak = listed(p.weak) or bool(st["attempted"] and st["accuracy"] < 60)
        priority = (
            8 * ("Due" in signals)
            + 4 * weak
            + 2 * ("Repeated errors" in signals)
            + 2 * ("Slow" in signals)
            + 3 * ("Low confidence" in signals)
            + 2 * ("Challenging" in signals)
            + int(not t.get("completed"))
            - 2 * listed(p.strong)
            - 2 * ("Strong" in signals)
        )
        action = (
            "Revisit the definition, work an easy example and retry missed items."
            if weak or priority >= 3
            else "Practise a timed set."
            if st["count"]
            else "Study the concept and solve a worked example."
        )
        t.update(stats=st, signals=signals, priority=priority, action=action)
    items.sort(key=lambda t: -t["priority"])
    days = {e.day for e in entries if e.completed and (e.minutes or e.questions)}
    streak = 0
    d = day if day in days else day - timedelta(days=1)
    while d in days:
        streak += 1
        d -= timedelta(days=1)
    history = [
        dict(id=e["id"], day=e["day"], mode=e["mode"], **e["result"]) for e in exams
    ]
    return dict(
        p=p,
        items=items,
        exams=exams,
        history=history,
        entries=entries,
        streak=streak,
        summary=stats(all_q),
        subjects=groups(all_q, "subject"),
        day=day,
    )


def schedule(
    data: Json,
    focus: str | None = None,
    length: int = 7,
    subject: str | None = None,
    revision: bool = False,
) -> list[Json]:
    p: Profile = data["p"]
    day: date = max(data["day"], p.start)
    options = [
        t
        for t in data["items"]
        if (not focus or t["topic"] == focus)
        and (not subject or t["subject"] == subject)
        and (revision or focus or not t.get("completed") or t["priority"] > 0)
    ]
    plans: list[Json] = []
    if not options:
        return plans
    pending = {t["topic"]: t for t in data["items"] if not t.get("completed")}
    queue = []
    for t in options:
        first = pending.get(t["prerequisite"])
        if first and first not in queue and not revision:
            queue.append(first)
        if t not in queue:
            queue.append(t)
    n = 0
    for offset in range(length):
        d = day + timedelta(days=offset)
        if d.weekday() not in p.days or d in p.busy or (p.exam and d >= p.exam):
            continue
        free = int(p.hours * 60) - sum(e.minutes for e in data["entries"] if e.day == d)
        if free < 5:
            continue
        late = p.exam is not None and (p.exam - d).days <= 21
        rounds = 0
        while free >= 5 and rounds < 10:
            topic = queue[n % len(queue)]
            block = min(free, p.block)
            kind: str = p.structure[n % len(p.structure)]
            if revision:
                kind = "Revision"
            elif rounds == 0 and (offset == 6 or (late and offset in (2, 5))):
                kind = "Mock"
            elif "Due" in topic["signals"] and rounds < p.revision_target:
                kind = "Revision"
            elif "Repeated errors" in topic["signals"] and rounds == 0:
                kind = "Error review"
            plans.append(
                dict(
                    day=str(d),
                    subject=topic["subject"],
                    title=f"{kind} · {topic['topic']}",
                    kind=kind if kind in ("Mock", "Revision") else "Study",
                    minutes=block,
                    completed=False,
                )
            )
            free -= block
            rounds += 1
            n += 1
    return plans


def digest(data: Json, weekly: bool) -> str:
    end = data["day"]
    start = str(end - timedelta(days=6 if weekly else 0))
    subset = [e for e in data["exams"] if start <= e["day"] <= str(end)]
    totals = stats([q for e in subset for q in e["questions"]])
    minutes = sum(
        e.minutes
        for e in data["entries"]
        if e.completed and start <= str(e.day) <= str(end)
    )
    due = [t["topic"] for t in data["items"] if "Due" in t["signals"]]
    priority = [t["topic"] for t in data["items"] if t["priority"] >= 3]
    return (
        f"{start} to {end} · {minutes} study minutes · {len(subset)} sets · {totals['correct']}/{totals['attempted']} attempted correct · {totals['skipped']} unanswered · {totals['average']} seconds per item. "
        + "Review due · "
        + (", ".join(due[:5]) or "none")
        + ". Focus · "
        + (", ".join(priority[:4]) or "No weak topics identified yet.")
    )
