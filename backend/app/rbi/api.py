import json
from datetime import timedelta
from uuid import UUID

from fastapi import APIRouter, HTTPException
from sqlalchemy import select

from app.auth import Active, now
from app.database import DB, audit
from app.models import Agent, GoogleMail, ResearchReport

from . import archive, evidence, practice, registry, service
from .contracts import (
    TOPICS,
    UNITS,
    Answer,
    Json,
    Practice,
    Preferences,
    Publication,
    Research,
)

router = APIRouter(prefix="/v1/rbi", tags=["Financial research"])


@router.get("")
def overview(db: DB, active: Active) -> Json:
    owner = active.owner_id
    row = service.state(db, owner)
    p = service.prefs(row)
    zone = service.zone(db, owner)
    day = now().astimezone(zone).date()
    items = evidence.records(db, owner)
    mail = []
    for facts in db.scalars(
        select(GoogleMail.facts)
        .where(
            GoogleMail.owner_id == owner,
            GoogleMail.category == "RBI & banking",
            GoogleMail.received >= now() - timedelta(days=30),
        )
        .order_by(GoogleMail.received.desc())
        .limit(10)
    ):
        msg = json.loads(facts)
        mail.append({k: msg.get(k, "") for k in ("subject", "sender")})
    reports = [
        {"title": r.title, "body": r.body, "id": r.id}
        for r in db.scalars(
            select(ResearchReport)
            .join(Agent)
            .where(ResearchReport.owner_id == owner, Agent.key == "rbi")
            .order_by(ResearchReport.updated_at.desc())
        )
    ]
    return dict(
        items=items,
        series=evidence.series(items),
        alerts=evidence.alerts(items, day, p),
        prefs=p,
        topics=TOPICS,
        units=UNITS,
        guide=evidence.GUIDE,
        syllabus=registry.syllabus(p.year),
        reviewed=archive.REVIEWED,
        today=day,
        timezone=zone.key,
        mail=mail,
        exercises=practice.history(db, owner),
        reports=reports,
        checks=row.checks if row else {},
        next_run=row.next_run if row else None,
        feeds=[
            dict(
                key=k,
                name=v.institution,
                category=v.category,
                url=v.root + v.path,
                method="API" if k in registry.SERIES else "RSS",
            )
            for k, v in registry.FEEDS.items()
        ],
        directory=registry.DIRECTORY,
    )


@router.put("/preferences")
def configure(data: Preferences, db: DB, active: Active) -> Json:
    row = service.locked(db, active.owner_id)
    row.preferences = data.model_dump_json()
    service.arm(row, service.zone(db, row.owner_id))
    audit(db, row.owner_id, "rbi.settings.saved", row.id)
    db.commit()
    return {"saved": True}


@router.post("/check/{key}")
def check(key: str, db: DB, active: Active) -> Json:
    row = service.locked(db, active.owner_id)
    result = service.refresh(db, row, key)
    service.arm(row, service.zone(db, row.owner_id))
    db.commit()
    return result


def ingest(db: DB, owner: UUID, items: list[Publication], provider: str) -> Json:
    row = service.locked(db, owner)
    day = now().astimezone(service.zone(db, owner)).date()
    if (
        not items
        or len(items) > 20
        or any(not x.published or x.published > day for x in items)
    ):
        raise HTTPException(422, "Provide 1–20 publications dated through today.")
    stats = evidence.ingest(db, owner, provider, items)
    audit(db, owner, "rbi.sources.imported", row.id)
    db.commit()
    return stats


@router.post("/archive")
def reviewed(db: DB, active: Active) -> Json:
    return ingest(db, active.owner_id, archive.reviewed(), "archive")


@router.post("/imports")
def add(items: list[Publication], db: DB, active: Active) -> Json:
    return ingest(db, active.owner_id, items, "manual")


@router.post("/reports")
def save(data: Research, db: DB, active: Active) -> Json:
    row = service.locked(db, active.owner_id)
    result = service.report(
        db, row, data, now().astimezone(service.zone(db, row.owner_id)).date()
    )
    db.commit()
    return {"message": result}


@router.post("/practice")
def prepare(req: Practice, db: DB, active: Active) -> Json:
    row = service.locked(db, active.owner_id)
    count = practice.create(
        db,
        row.owner_id,
        req,
        evidence.records(db, row.owner_id),
        now().astimezone(service.zone(db, row.owner_id)).date(),
    )
    audit(db, row.owner_id, "rbi.practice.created", row.id)
    db.commit()
    return {"count": count}


@router.post("/practice/{key}")
def answer(key: UUID, data: Answer, db: DB, active: Active) -> Json:
    owner = active.owner_id
    practice.submit(
        db, owner, key, data.answer, now().astimezone(service.zone(db, owner)).date()
    )
    audit(db, owner, "rbi.practice.answered", key)
    db.commit()
    return {"saved": True}
