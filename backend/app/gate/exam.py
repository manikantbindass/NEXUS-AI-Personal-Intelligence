"""Private test snapshots. The client never supplies grades or elapsed time."""

import json
import secrets
from datetime import timedelta
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import now
from app.database import audit
from app.models import GateProfile, GateSession, StudyEntry

from . import archive, catalog, learning, practice
from .contracts import Json, Profile, Response, Start


def bank(db: Session, row: GateProfile) -> list[Json]:
    return archive.previous(row.paper) + learning.materials(db, row, "question")


def selection(db: Session, row: GateProfile, req: Start) -> list[Json]:
    p = Profile.model_validate_json(row.settings)
    state = json.loads(row.progress)
    items = learning.topics(p, state)
    if req.mode == "Full mock" and (
        req.source not in ("Generated", "Official")
        or req.kind
        or req.topics
        or req.ids
        or req.difficulty
        or (req.source == "Official" and not req.paper_set)
    ):
        raise HTTPException(
            422, "Choose a complete original set or an unfiltered generated mock."
        )
    if req.source == "Generated":
        return practice.make(p, items, req, secrets.randbits(64))
    pool = {q["key"]: q for q in bank(db, row)}
    if req.source in ("Mistakes", "Bookmarks", "Yesterday"):
        yesterday = str(
            now().astimezone(learning.zone(db, row.owner_id)).date() - timedelta(days=1)
        )
        prior: dict[str, Json] = {}
        for e in learning.sessions(db, row):
            if req.source == "Yesterday" and e["day"] != yesterday:
                continue
            for q in e["questions"]:
                if req.source == "Bookmarks" or q["outcome"] == "Incorrect":
                    prior.setdefault(q["key"], q)
        if req.source == "Bookmarks":
            pool = {
                k: v
                for k, v in {**pool, **prior}.items()
                if k in state.get("bookmark", [])
            }
        else:
            pool = {k: v for k, v in prior.items() if k not in state.get("resolve", [])}
    else:
        pool = {k: v for k, v in pool.items() if v["source"] == req.source}
    picked = [
        q
        for q in pool.values()
        if (not req.ids or q["key"] in req.ids)
        and (not req.paper_set or q.get("paper_set") == req.paper_set)
        and (not req.topics or q["topic"] in req.topics)
        and (not req.kind or q["kind"] == req.kind)
        and (not req.difficulty or q["difficulty"] == req.difficulty)
    ]
    limit = 65 if req.mode == "Full mock" else req.count
    if len(picked) < limit:
        raise HTTPException(
            422,
            f"Only {len(picked)} eligible items. Reduce the question count or change filters.",
        )
    return picked[:limit]


def running(db: Session, owner: UUID) -> GateSession | None:
    return db.scalar(
        select(GateSession)
        .where(GateSession.owner_id == owner, GateSession.finished.is_(None))
        .with_for_update()
    )


def start(db: Session, row: GateProfile, req: Start) -> GateSession:
    if running(db, row.owner_id):
        raise HTTPException(409, "Resume or submit your current test first.")
    questions = selection(db, row, req)
    items = {
        t["topic"]: t
        for t in learning.topics(
            Profile.model_validate_json(row.settings), json.loads(row.progress)
        )
    }
    full = req.mode == "Full mock"
    penalty = req.penalty or full
    for q in questions:
        for k in ("thirds", "outcome", "response", "review"):
            q.pop(k, None)
        q.update(
            seconds=0,
            review=False,
            response="",
            paper=row.paper,
            negative=round(q["marks"] / 3, 3) if penalty and q["kind"] == "MCQ" else 0,
        )
        if q["subject"] == row.paper and q["topic"] in items:
            q["subject"] = items[q["topic"]]["subject"]
    time = now()
    config = dict(
        start=time.isoformat(),
        mode=req.mode,
        source=req.source,
        questions=questions,
        cursor=0,
        revision=0,
        hints=req.hints and req.mode == "Practice",
        penalty=penalty,
        scheme=catalog.PATTERN.get(2026 if req.source == "Official" else row.year, "")
        if penalty and row.paper in catalog.PAPERS
        else "",
    )
    item = GateSession(
        owner_id=row.owner_id,
        profile_id=row.id,
        created_at=time,
        deadline=time + timedelta(minutes=180 if full else req.minutes),
        payload=json.dumps(config),
    )
    db.add(item)
    db.flush()
    audit(db, row.owner_id, "gate.test.started", item.id)
    return item


def public(q: Json, hints: bool = False) -> Json:
    return {
        k: v
        for k, v in q.items()
        if k not in {"solution", "answer", "answer_url", "thirds", "outcome"}
        and (k != "hint" or hints)
    }


def view(item: GateSession) -> Json:
    data = json.loads(item.payload)
    if not item.finished:
        data["questions"] = [public(q, data["hints"]) for q in data["questions"]]
    return dict(
        **data,
        id=str(item.id),
        deadline=item.deadline,
        finished=item.finished,
        server=now(),
    )


def advance(
    db: Session,
    row: GateProfile,
    item: GateSession,
    answer: Response | None = None,
    submit: bool = False,
) -> None:
    if item.finished:
        return
    instant = now()
    if not submit and answer is None and instant < item.deadline:
        return
    payload = json.loads(item.payload)
    qs = payload["questions"]
    elapsed = int((min(instant, item.deadline) - item.created_at).total_seconds())
    qs[payload["cursor"]]["seconds"] += max(0, elapsed - sum(q["seconds"] for q in qs))
    if instant < item.deadline and answer:
        if answer.revision != payload["revision"] or answer.index != payload["cursor"]:
            raise HTTPException(409, "Test changed in another tab. Reload to resume.")
        if max(answer.index, answer.cursor) >= len(qs):
            raise HTTPException(422, "Unknown question.")
        q = qs[answer.index]
        practice.evaluate(q, answer.answer, payload["penalty"])
        q.update(response=answer.answer.strip().upper(), review=answer.review)
        payload.update(cursor=answer.cursor, revision=payload["revision"] + 1)
    if submit or instant >= item.deadline:
        item.finished = min(instant, item.deadline)
        day = item.finished.astimezone(learning.zone(db, row.owner_id)).date()
        for q in qs:
            q["outcome"], q["thirds"] = practice.evaluate(
                q, q["response"], payload["penalty"]
            )
        result = learning.stats(qs)
        payload.update(
            day=str(day),
            result=result,
            subjects=learning.groups(qs, "subject"),
            topics=learning.groups(qs, "topic"),
            expired=instant >= item.deadline,
        )
        state = json.loads(row.progress)
        p = Profile.model_validate_json(row.settings)
        errors = {q["key"] for q in qs if q["outcome"] == "Incorrect"}
        state["resolve"] = [k for k in state.get("resolve", []) if k not in errors]
        for t in learning.topics(p, state):
            metrics = payload["topics"].get(t["topic"])
            if metrics and metrics["attempted"]:
                learning.review(
                    db, row, p, state, t["topic"], day, not metrics["wrong"], False
                )
        row.progress = json.dumps(state)
        db.add(
            StudyEntry(
                owner_id=row.owner_id,
                subject=f"GATE {row.paper} {row.year}",
                title=f"{payload['mode']} · {payload['source']}",
                day=day,
                kind="Mock"
                if payload["mode"] != "Practice" and result["attempted"]
                else "Study",
                completed=True,
                minutes=elapsed // 60,
                questions=result["attempted"],
                correct=result["correct"],
            )
        )
        audit(
            db,
            row.owner_id,
            "gate.test.expired" if payload["expired"] else "gate.test.submitted",
            item.id,
        )
    item.payload = json.dumps(payload)
