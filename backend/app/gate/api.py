import json
from datetime import timedelta
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Header, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.auth import Active, now
from app.career.api import read_document
from app.database import DB, audit
from app.models import (
    GateMaterial,
    GateProfile,
    GateSession,
    GoogleMail,
    ResearchReport,
    UserProfile,
)
from app.workspace import missing

from . import catalog, exam, learning, practice, scheduler
from .contracts import (
    Feedback,
    Json,
    Note,
    Plan,
    Profile,
    Progress,
    Question,
    Response,
    Start,
    Topic,
    Tutor,
)

router = APIRouter(prefix="/v1/gate", tags=["GATE"])


def profile(db: DB, active: Active) -> GateProfile:
    row = learning.current(db, active.owner_id, True)
    if not row:
        raise HTTPException(409, "Set up your exam profile first.")
    return row


def commit(db: DB, row: GateProfile, event: str) -> None:
    try:
        audit(db, row.owner_id, "gate." + event, row.id)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Duplicate record or concurrent update.") from None


@router.put("/profile")
def configure(p: Profile, db: DB, active: Active) -> Json:
    owner = active.owner_id
    db.scalar(
        select(UserProfile).where(UserProfile.owner_id == owner).with_for_update()
    )
    prior = learning.current(db, owner, True)
    row = db.scalar(
        select(GateProfile).where(
            GateProfile.owner_id == owner,
            GateProfile.paper == p.paper,
            GateProfile.year == p.year,
        )
    )
    if prior and prior != row:
        if exam.running(db, owner):
            raise HTTPException(409, "Submit your test before switching exam profiles.")
        prior.active = False
        db.flush()
    if not row:
        row = GateProfile(owner_id=owner, paper=p.paper, year=p.year)
        db.add(row)
    row.settings = p.model_dump_json()
    row.active = True
    row.next_run = scheduler.next_run(p, learning.zone(db, owner))
    db.flush()
    commit(db, row, "profile.saved")
    return {"id": row.id}


@router.get("")
def overview(db: DB, active: Active) -> Json:
    owner = active.owner_id
    zone = learning.zone(db, owner)
    day = now().astimezone(zone).date()
    base: Json = dict(
        today=day,
        timezone=zone.key,
        papers=catalog.PAPERS,
        dates=catalog.DATES,
        schedule_url=catalog.SCHEDULE,
        profiles=[
            json.loads(s)
            for s in db.scalars(
                select(GateProfile.settings).where(GateProfile.owner_id == owner)
            )
        ],
    )
    row = learning.current(db, owner)
    if not row:
        return base
    data = learning.analysis(db, row, day)
    state = json.loads(row.progress)
    p = data["p"]
    exams = data["exams"]
    flags = {k: state.get(k, []) for k in ("resolve", "flag", "bookmark")}
    attempts: Json = {}
    mistakes: Json = {}
    for e in exams:
        for q in e["questions"]:
            attempts.setdefault(q["key"], []).append(q["outcome"])
            if q["outcome"] == "Incorrect" and q["key"] not in flags["resolve"]:
                mistakes.setdefault(q["key"], dict(**q, day=e["day"]))
    inbox = [
        {k: v for k, v in json.loads(m).items() if k in {"subject", "sender", "fields"}}
        for m in db.scalars(
            select(GoogleMail.facts)
            .where(
                GoogleMail.owner_id == owner,
                GoogleMail.category == "GATE",
                GoogleMail.received >= now() - timedelta(days=30),
            )
            .order_by(GoogleMail.received.desc())
            .limit(12)
        )
    ]
    return {
        **base,
        "profile": p,
        "id": row.id,
        "next_run": row.next_run,
        "scheme": catalog.PATTERN.get(row.year)
        if row.paper in catalog.PAPERS
        else None,
        "items": data["items"],
        "plan": learning.schedule(data),
        "history": data["history"],
        "streak": data["streak"],
        "summary": data["summary"],
        "subjects": data["subjects"],
        "resources": catalog.resources(p),
        "notes": learning.materials(db, row, "note"),
        "flags": flags,
        "mistakes": list(mistakes.values()),
        "inbox": inbox,
        "bank": [
            {**exam.public(q), "attempts": attempts.get(q["key"], [])}
            for q in exam.bank(db, row)
        ],
        "chat": state.get("chat", []),
        "lessons": {
            k: v._asdict()
            for k, v in practice.LESSONS.items()
            if any(t["topic"] == k and t["tutor"] for t in data["items"])
        },
        "running": db.scalar(
            select(GateSession.id).where(
                GateSession.owner_id == owner, GateSession.finished.is_(None)
            )
        ),
        "reports": [
            dict(title=r.title, body=r.body)
            for r in db.scalars(
                select(ResearchReport)
                .where(
                    ResearchReport.owner_id == owner,
                    ResearchReport.title.startswith(f"GATE {p.paper} {p.year} · "),
                )
                .order_by(ResearchReport.updated_at.desc())
                .limit(10)
            )
        ],
    }


@router.post("/topics")
def add_topics(items: list[Topic], db: DB, active: Active) -> Json:
    row = profile(db, active)
    state = json.loads(row.progress)
    manual = state.setdefault("manual", [])
    existing = {
        t["topic"].casefold()
        for t in learning.topics(Profile.model_validate_json(row.settings), state)
    }
    if not 1 <= len(items) <= 100 or len(manual) + len(items) > 400:
        raise HTTPException(422, "Import 1–100 topics, up to 400 per profile.")
    for t in items:
        if t.topic.casefold() in existing:
            raise HTTPException(409, "Topic already exists in this paper and year.")
        manual.append(dict(**t.model_dump(), official=False))
        existing.add(t.topic.casefold())
    row.progress = json.dumps(state)
    commit(db, row, "syllabus.imported")
    return {"added": len(items)}


@router.put("/progress")
def progress(data: Progress, db: DB, active: Active) -> Json:
    row = profile(db, active)
    learning.valid_topic(row, data.topic)
    state = json.loads(row.progress)
    item: Json = state.setdefault("topics", {}).setdefault(data.topic, {})
    item.update(
        confidence=data.confidence, completed=data.completed, challenge=data.challenge
    )
    if data.recall:
        learning.review(
            db,
            row,
            Profile.model_validate_json(row.settings),
            state,
            data.topic,
            now().astimezone(learning.zone(db, row.owner_id)).date(),
            data.recall == "Remembered",
            True,
        )
    row.progress = json.dumps(state)
    commit(db, row, "progress.updated")
    return item


@router.post("/planner")
def planner(data: Plan, db: DB, active: Active) -> list[Json]:
    row = profile(db, active)
    if data.topic:
        learning.valid_topic(row, data.topic)
    return learning.schedule(
        learning.analysis(
            db, row, now().astimezone(learning.zone(db, row.owner_id)).date()
        ),
        data.topic,
        data.days,
        data.subject,
    )


@router.post("/tutor")
def tutor(data: Tutor, db: DB, active: Active) -> Json:
    row = profile(db, active)
    item = learning.valid_topic(row, data.topic)
    state = json.loads(row.progress)
    chat = state.setdefault("chat", [])
    prior = next((c["prompt"] for c in reversed(chat) if c["topic"] == data.topic), "")
    reply = (
        practice.explain(data.topic, data.level, data.prompt, prior)
        if item["tutor"]
        else "No reviewed lesson for that topic. Consult your notes or the original material."
    )
    turn = dict(**data.model_dump(), answer=reply, url=item["url"])
    state["chat"] = [*chat[-29:], turn]
    row.progress = json.dumps(state)
    commit(db, row, "tutor.answered")
    return turn


def store(db: DB, row: GateProfile, kind: str, body: Json, key: str) -> None:
    db.add(
        GateMaterial(
            owner_id=row.owner_id,
            profile_id=row.id,
            kind=kind,
            fingerprint=key,
            body=json.dumps(body),
        )
    )


@router.post("/questions")
def questions(items: list[Question], db: DB, active: Active) -> Json:
    row = profile(db, active)
    if not 1 <= len(items) <= 65:
        raise HTTPException(422, "Choose 1–65 questions.")
    for q in items:
        topic = learning.valid_topic(row, q.topic)
        key = practice.fingerprint(q.statement)
        store(
            db,
            row,
            "question",
            dict(
                **q.model_dump(), subject=topic["subject"], key=key, source="Imported"
            ),
            key,
        )
    commit(db, row, "questions.imported")
    return {"added": len(items)}


@router.post("/notes")
def note(data: Note, db: DB, active: Active) -> Json:
    row = profile(db, active)
    learning.valid_topic(row, data.topic)
    store(
        db,
        row,
        "note",
        data.model_dump(),
        practice.fingerprint(data.topic + "\n" + data.text),
    )
    commit(db, row, "note.saved")
    return {"saved": True}


@router.post("/notes/file")
async def upload(
    topic: str,
    request: Request,
    db: DB,
    active: Active,
    x_filename: Annotated[str, Header()],
) -> Json:
    name, raw, parsed = await read_document(request, x_filename)
    row = profile(db, active)
    learning.valid_topic(row, topic)
    import hashlib

    key = hashlib.sha256(raw).hexdigest()
    store(
        db,
        row,
        "note",
        dict(
            title=name,
            topic=topic,
            category="Document",
            text=parsed["text"],
            tags="Imported",
            url="",
            saved=False,
            checksum=key,
        ),
        key,
    )
    commit(db, row, "document.imported")
    return {"saved": True}


@router.delete("/materials/{key}", status_code=204)
def remove(key: UUID, db: DB, active: Active) -> None:
    row = profile(db, active)
    item = db.scalar(
        select(GateMaterial).where(
            GateMaterial.id == key,
            GateMaterial.owner_id == row.owner_id,
            GateMaterial.profile_id == row.id,
        )
    )
    if not item:
        raise missing()
    db.delete(item)
    commit(db, row, "material.removed")


@router.put("/feedback")
def feedback(data: Feedback, db: DB, active: Active) -> Json:
    row = profile(db, active)
    state = json.loads(row.progress)
    known = {q["key"] for q in exam.bank(db, row)}
    for test in db.scalars(
        select(GateSession.payload).where(
            GateSession.owner_id == row.owner_id, GateSession.profile_id == row.id
        )
    ):
        known.update(q["key"] for q in json.loads(test)["questions"])
    if data.key not in known:
        raise missing()
    keys = set(state.get(data.action, []))
    if data.value:
        keys.add(data.key)
    else:
        keys.discard(data.key)
    state[data.action] = sorted(keys)
    row.progress = json.dumps(state)
    commit(db, row, "question." + data.action)
    return {"value": data.value}


@router.post("/sessions")
def begin(data: Start, db: DB, active: Active) -> Json:
    row = profile(db, active)
    test = exam.start(db, row, data)
    db.commit()
    return exam.view(test)


def owned(db: DB, row: GateProfile, key: UUID) -> GateSession:
    test = db.scalar(
        select(GateSession)
        .where(
            GateSession.owner_id == row.owner_id,
            GateSession.profile_id == row.id,
            GateSession.id == key,
        )
        .with_for_update()
    )
    if not test:
        raise missing()
    return test


@router.get("/sessions/{key}")
def load(key: UUID, db: DB, active: Active) -> Json:
    row = profile(db, active)
    test = owned(db, row, key)
    exam.advance(db, row, test)
    db.commit()
    return exam.view(test)


@router.put("/sessions/{key}")
def save(key: UUID, answer: Response, db: DB, active: Active) -> Json:
    row = profile(db, active)
    test = owned(db, row, key)
    if test.finished:
        raise HTTPException(409, "Already submitted.")
    exam.advance(db, row, test, answer)
    db.commit()
    return exam.view(test)


@router.post("/sessions/{key}/submit")
def submit(key: UUID, db: DB, active: Active) -> Json:
    row = profile(db, active)
    test = owned(db, row, key)
    exam.advance(db, row, test, submit=True)
    db.commit()
    return exam.view(test)


@router.post("/reports/{period}")
def report(period: Literal["daily", "weekly"], db: DB, active: Active) -> Json:
    row = profile(db, active)
    scheduler.save_report(
        db,
        row,
        learning.analysis(
            db, row, now().astimezone(learning.zone(db, row.owner_id)).date()
        ),
        period == "weekly",
    )
    db.commit()
    return {"saved": True}
