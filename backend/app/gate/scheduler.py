"""Use the existing API clock and report store. Calendar writes stay in Google reviews."""

from datetime import UTC, date, datetime, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app import database
from app.auth import now
from app.membership import eligible_owners
from app.models import Agent, GateProfile, GateSession, ResearchReport

from . import exam, learning
from .contracts import Json, Profile


def next_run(p: Profile, zone: ZoneInfo) -> datetime | None:
    if not p.scheduled:
        return None
    instant = now().astimezone(zone)
    h, m = map(int, p.at.split(":"))
    at = instant.replace(hour=h, minute=m, second=0, microsecond=0)
    return (at + timedelta(days=int(at <= instant))).astimezone(UTC)


def save_report(db: Session, row: GateProfile, data: Json, weekly: bool) -> None:
    day: date = data["day"]
    title = f"GATE {row.paper} {row.year} · {'Weekly' if weekly else 'Daily'} · {day}"
    agent = db.scalars(select(Agent.id).where(Agent.key == "gate")).one()
    item = db.scalar(
        select(ResearchReport).where(
            ResearchReport.owner_id == row.owner_id,
            ResearchReport.agent_id == agent,
            ResearchReport.title == title,
        )
    )
    if not item:
        item = ResearchReport(owner_id=row.owner_id, agent_id=agent, title=title)
        db.add(item)
    item.body = learning.digest(data, weekly)
    database.audit(db, row.owner_id, "gate.report.generated", row.id)


def tick() -> None:
    with Session(database.engine) as db:
        owners = eligible_owners(db)
    for owner in owners:
        try:
            with Session(database.engine) as db, db.begin():
                database.set_owner(db, owner)
                row = db.scalar(
                    select(GateProfile)
                    .where(GateProfile.owner_id == owner, GateProfile.active)
                    .with_for_update(skip_locked=True)
                )
                if not row:
                    continue
                instant = now()
                test = db.scalar(
                    select(GateSession)
                    .where(
                        GateSession.owner_id == owner,
                        GateSession.finished.is_(None),
                        GateSession.deadline <= instant,
                    )
                    .with_for_update(skip_locked=True)
                )
                if test:
                    exam.advance(db, row, test)
                if row.next_run and row.next_run <= instant:
                    p = Profile.model_validate_json(row.settings)
                    zone = learning.zone(db, owner)
                    day = instant.astimezone(zone).date()
                    data = learning.analysis(db, row, day)
                    save_report(db, row, data, False)
                    if day.weekday() == p.weekly_day:
                        save_report(db, row, data, True)
                    row.next_run = next_run(p, zone)
        except (SQLAlchemyError, ValueError):
            continue
