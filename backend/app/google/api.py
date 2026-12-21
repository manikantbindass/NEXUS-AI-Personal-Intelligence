import json
from datetime import timedelta
from uuid import UUID

from fastapi import HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import Active, now
from app.database import DB, audit
from app.models import Agent, GoogleMail, GoogleReview
from app.schemas import AgentView

from . import briefing, mail
from . import client as google
from .calendar import Preferences, events_for, prefs, slots
from .client import Json
from .oauth import router as router
from .reviews import preview
from .sync import next_run, synchronize


def registry(db: Session, owner: UUID) -> list[AgentView]:
    from app.access import disabled

    denied = disabled(db, owner)
    linked = google.linked(db, owner)
    items = [
        AgentView.model_validate(a)
        for a in db.scalars(select(Agent).order_by(Agent.enabled.desc(), Agent.key))
    ]
    for item in items:
        if linked and item.key == "email":
            item.enabled = True
            item.description = (
                "Read synced Gmail summaries and prepare local responses."
            )
        if item.key in denied:
            item.enabled = False
    return items


def snapshot(db: Session, owner: UUID) -> Json:
    record = google.state_for(db, owner)
    link = google.account(db, owner)
    info: Json = {"configured": google.configured(), "connected": False}
    if not record or not link:
        return info
    saved = json.loads(link.credential)
    cursor = json.loads(record.cursor or "{}")
    p = prefs(record)
    reviews = list(
        db.scalars(
            select(GoogleReview)
            .where(
                GoogleReview.owner_id == owner,
                GoogleReview.expires_at > now() - timedelta(days=1),
            )
            .order_by(GoogleReview.created_at.desc())
            .limit(40)
        )
    )
    morning = json.loads(record.briefing or "{}")
    return {
        **info,
        "connected": True,
        "email": saved["email"],
        "permissions": [k for k, v in google.WRITE.items() if v in saved["scopes"]],
        "preferences": p.model_dump(),
        "synced": record.synced,
        "failure": record.failure,
        "next_run": record.next_run,
        "older": bool(cursor.get("older")),
        "catching_up": bool(cursor.get("next")),
        "reviews": [preview(r) for r in reviews],
        "briefing": briefing.digest(db, record) if record.synced else None,
        "morning": morning if morning.get("date") == str(p.local().date()) else None,
        "events": events_for(record)
        if record.synced and now() - record.synced < timedelta(days=1)
        else [],
        "calendar_current": bool(
            record.events
            and record.synced
            and now() - record.synced < timedelta(hours=3)
            and not record.failure
        ),
        "slots": slots(record),
    }


@router.get("/status")
def status(db: DB, active: Active) -> Json:
    return snapshot(db, active.owner_id)


@router.get("/briefing")
def daily(db: DB, active: Active) -> Json:
    state, _ = google.require(db, active.owner_id)
    if not state.synced:
        raise HTTPException(409, "Sync first.")
    return briefing.digest(db, state)


@router.put("/preferences")
def preferences(data: Preferences, db: DB, active: Active) -> Preferences:
    state, _ = google.require(db, active.owner_id)
    if prefs(state).timezone != data.timezone:
        state.events = None
    state.briefing = None
    state.preferences = data.model_dump()
    state.next_run = next_run(state)
    audit(db, active.owner_id, "google.preferences.updated")
    db.commit()
    return data


@router.post("/sync")
def sync(db: DB, active: Active, older: bool = False) -> dict[str, int]:
    return {"added": synchronize(db, *google.require(db, active.owner_id), older)}


@router.get("/mail")
def inbox(
    db: DB,
    active: Active,
    q: str = Query("", max_length=150),
    category: str = Query("", max_length=64),
    career: bool = False,
    offset: int = Query(0, ge=0),
    limit: int = Query(25, ge=1, le=250),
) -> Json:
    state, _ = google.require(db, active.owner_id)
    items = [
        briefing.view(m)
        for m in briefing.messages(db, active.owner_id)
        if not category or m.category == category
    ]
    if career:
        items = mail.leads(items)
    if q:
        items = [
            m
            for m in items
            if q.casefold()
            in " ".join([m["sender"], m["subject"], m["summary"]]).casefold()
        ]
    return {
        "items": items[offset : offset + limit],
        "count": len(items),
        "older": bool(json.loads(state.cursor or "{}").get("older")),
    }


def owned(db: Session, owner: UUID, key: UUID) -> GoogleMail:
    row = db.scalar(
        select(GoogleMail).where(
            GoogleMail.owner_id == owner,
            GoogleMail.id == key,
            GoogleMail.received >= now() - timedelta(days=30),
        )
    )
    if not row:
        raise HTTPException(404, "Message unavailable.")
    return row


@router.get("/mail/{key}")
def detail(key: UUID, db: DB, active: Active) -> Json:
    _, link = google.require(db, active.owner_id)
    row = owned(db, active.owner_id, key)
    item = mail.fetch(google.access(link), row.remote_id)
    body = mail.content(item["payload"])
    db.commit()
    return {
        **briefing.view(row),
        "body": body or "No supported inline text. Check Gmail directly.",
    }


@router.post("/mail/{key}/draft")
def draft(key: UUID, db: DB, active: Active) -> Json:
    google.require(db, active.owner_id)
    info = briefing.view(owned(db, active.owner_id, key))
    if not info["suggestion"]:
        raise HTTPException(409, "No suggested response for this category.")
    return {
        "action": "send",
        "recipient": info["address"],
        "subject": ("Re: " + info["subject"])[:180],
        "body": info["suggestion"],
    }


@router.get("/calendar")
def calendar(db: DB, active: Active, minutes: int = Query(60, ge=15, le=480)) -> Json:
    state, _ = google.require(db, active.owner_id)
    return {
        "events": events_for(state)
        if state.synced and now() - state.synced < timedelta(days=1)
        else [],
        "slots": slots(state, minutes),
        "timezone": prefs(state).timezone,
    }
