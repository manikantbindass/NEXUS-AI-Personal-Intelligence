from datetime import UTC, date, datetime, timedelta
from uuid import UUID
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app import database
from app.auth import now
from app.membership import eligible_owners
from app.models import Agent, FinanceState, ResearchReport, UserProfile

from . import evidence, sources
from .contracts import Json, Preferences, Research


def zone(db: Session, owner: UUID) -> ZoneInfo:
    return ZoneInfo(
        db.scalars(
            select(UserProfile.timezone).where(UserProfile.owner_id == owner)
        ).one()
    )


def state(db: Session, owner: UUID, write: bool = False) -> FinanceState | None:
    query = select(FinanceState).where(FinanceState.owner_id == owner)
    if write:
        db.scalar(
            select(UserProfile.id)
            .where(UserProfile.owner_id == owner)
            .with_for_update()
        )
        query = query.with_for_update()
    row = db.scalar(query)
    if not row and write:
        row = FinanceState(owner_id=owner)
        db.add(row)
        db.flush()
    return row


def locked(db: Session, owner: UUID) -> FinanceState:
    row = state(db, owner, True)
    assert row
    return row


def prefs(row: FinanceState | None) -> Preferences:
    return Preferences.model_validate_json(row.preferences) if row else Preferences()


def alert_count(db: Session, owner: UUID, day: date) -> int:
    row = state(db, owner)
    return (
        len(evidence.alerts(evidence.records(db, owner), day, prefs(row))) if row else 0
    )


def refresh(db: Session, row: FinanceState, key: str) -> Json:
    if key not in sources.FEEDS:
        raise HTTPException(404, "Unknown source.")
    checks: Json = dict(row.checks)
    last = checks.get(key, {})
    stamp = now()
    if last and datetime.fromisoformat(last["attempt"]) + timedelta(minutes=15) > stamp:
        raise HTTPException(429, "Wait 15 minutes between checks of this source.")
    try:
        items = sources.fetch(key)
        stats = evidence.ingest(db, row.owner_id, key, items)
        result = {"status": "Success", "success": stamp.isoformat(), **stats}
    except sources.FeedError as exc:
        result = {"status": str(exc), "success": last.get("success")}
    result["attempt"] = stamp.isoformat()
    checks[key] = result
    row.checks = checks
    database.audit(
        db,
        row.owner_id,
        "rbi.source." + ("checked" if result["status"] == "Success" else "failed"),
        row.id,
    )
    return result


def report(db: Session, row: FinanceState, req: Research, day: date) -> str:
    end = req.end or day
    if end > day:
        raise HTTPException(422, "Choose an end date through today.")
    rows = evidence.select_rows(
        evidence.records(db, row.owner_id), end, req.period, req.topic
    )
    if not rows:
        return "No dated evidence in this window. No report saved."
    ranked = evidence.relevant(rows, req.question)
    body = evidence.digest(req.question, ranked[:15], end, req.period)
    if len(rows) > 15:
        body += f"\nShowing 15 of {len(rows)} records."
    agent = db.scalars(select(Agent.id).where(Agent.key == "rbi")).one()
    title = (
        f"RBI · {req.period.title()} · {end} · {req.topic or 'All'} · {req.question}"
    )
    existing = db.scalar(
        select(ResearchReport).where(
            ResearchReport.owner_id == row.owner_id,
            ResearchReport.agent_id == agent,
            ResearchReport.title == title,
        )
    )
    if existing and existing.body == body:
        return "Unchanged. The existing report is current for this selection."
    if not existing:
        existing = ResearchReport(owner_id=row.owner_id, agent_id=agent, title=title)
        db.add(existing)
    existing.body = body
    database.audit(db, row.owner_id, "rbi.report.saved", row.id)
    return "Report saved."


def times(
    row: FinanceState, p: Preferences, tz: ZoneInfo, instant: datetime | None = None
) -> dict[str, datetime]:
    local = (instant or now()).astimezone(tz)
    h, m = map(int, p.at.split(":"))
    today = local.replace(hour=h, minute=m, second=0, microsecond=0)
    result = {}
    checks: Json = dict(row.checks)
    for key, hours in p.feeds.items():
        stamp = checks.get(key, {}).get("attempt")
        result[key] = (
            datetime.fromisoformat(stamp) + timedelta(hours=hours) if stamp else local
        )
    if p.reports:
        result["reports"] = today + timedelta(
            days=int(checks.get("reports") == str(local.date()))
        )
    return result


def arm(row: FinanceState, tz: ZoneInfo) -> None:
    upcoming = times(row, prefs(row), tz)
    row.next_run = min(upcoming.values()).astimezone(UTC) if upcoming else None


def tick() -> None:
    with Session(database.engine) as db:
        owners = eligible_owners(db)
    for owner in owners:
        try:
            with Session(database.engine) as db, db.begin():
                database.set_owner(db, owner)
                row = db.scalar(
                    select(FinanceState)
                    .where(
                        FinanceState.owner_id == owner, FinanceState.next_run <= now()
                    )
                    .with_for_update(skip_locked=True)
                )
                if not row:
                    continue
                config = prefs(row)
                tz = zone(db, owner)
                local = now().astimezone(tz)
                due = [
                    k for k, t in times(row, config, tz, local).items() if t <= local
                ]
                # One source per owner per tick. Finish due reads before digesting.
                key = next((k for k in due if k != "reports"), None)
                if key:
                    refresh(db, row, key)
                elif "reports" in due:
                    for period in set(config.reports):
                        if period == "weekly" and local.weekday() != 6:
                            continue
                        if period == "monthly" and (local + timedelta(days=1)).day != 1:
                            continue
                        report(db, row, Research(period=period), local.date())
                    row.checks = {**row.checks, "reports": str(local.date())}
                arm(row, tz)
        except (HTTPException, ValueError, SQLAlchemyError):
            continue
