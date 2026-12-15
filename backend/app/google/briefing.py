import json
import re
from datetime import timedelta
from uuid import UUID
from zoneinfo import ZoneInfo

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import now
from app.models import GoogleMail, GoogleState

from .calendar import events_for, on_day, prefs, slots
from .client import Json
from .mail import CAREER


def messages(db: Session, owner: UUID) -> list[GoogleMail]:
    return list(
        db.scalars(
            select(GoogleMail)
            .where(
                GoogleMail.owner_id == owner,
                GoogleMail.received >= now() - timedelta(days=30),
            )
            .order_by(GoogleMail.received.desc(), GoogleMail.id)
            .limit(250)
        )
    )


def view(row: GoogleMail) -> Json:
    facts = json.loads(row.facts)
    facts.pop("thread", None)
    return {**facts, "id": str(row.id), "received": row.received.isoformat()}


def digest(db: Session, state: GoogleState) -> Json:
    p = prefs(state)
    today = p.local().date()
    rows = messages(db, state.owner_id)
    current = [
        r for r in rows if r.received.astimezone(ZoneInfo(p.timezone)).date() == today
    ]
    mail = [view(r) for r in rows]
    events = (
        events_for(state)
        if state.synced and now() - state.synced < timedelta(days=1)
        else []
    )
    schedule = on_day(events, today, p.timezone)
    upcoming = [e for e in events if e["end"][:10] >= str(today)]
    interviews = [
        e for e in upcoming if re.search("interview|technical round", e["title"], re.I)
    ]
    conflicts = [e for e in schedule if e["conflict"]]
    deadlines = [
        e["start"][:10] + " · " + e["title"]
        for e in upcoming
        if re.search("due|deadline|submission|exam", e["title"], re.I)
    ]
    deadlines.extend(
        m["subject"] + " · " + m["fields"]["deadline"]
        for m in mail
        if m["fields"].get("deadline")
    )
    important = [view(r)["subject"] for r in current if r.important]
    pending = [m for m in mail if m["category"] in CAREER and not m["answered"]]
    priority = (
        "Resolve calendar conflicts"
        if conflicts
        else "Check deadline dates"
        if deadlines
        else "Prepare for the next interview"
        if interviews
        else "Review career replies"
        if pending
        else "Reserve a focused study block"
    )
    return dict(
        date=str(today),
        total=len(current),
        important=important,
        unread=sum(r.important and r.unread for r in rows),
        pending=len(pending),
        today=schedule,
        interviews=interviews,
        deadlines=deadlines[:12],
        conflicts=len(conflicts),
        slots=slots(state, 60, today),
        priority=priority,
        highlights=[
            m["subject"] + " · " + m["summary"][:100]
            for m in (view(r) for r in current[:5])
        ],
    )
