import hashlib
import json
from datetime import UTC, datetime, timedelta
from uuid import UUID
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app import database
from app.auth import now
from app.membership import eligible_owners
from app.models import CareerState, Opportunity

from . import sources
from .contracts import Board, Json, Settings
from .service import event, report, snapshot


def next_run(p: Settings) -> datetime | None:
    if not p.scheduled:
        return None
    local = now().astimezone(ZoneInfo(p.timezone))
    hour, minute = map(int, p.at.split(":"))
    scheduled = local.replace(hour=hour, minute=minute, second=0, microsecond=0)
    return (scheduled + timedelta(days=int(scheduled <= local))).astimezone(UTC)


def ingest(db: Session, owner: UUID, board: Board, rows: list[Json]) -> Json:
    jobs = list(
        db.scalars(
            select(Opportunity).where(Opportunity.owner_id == owner).with_for_update()
        )
    )
    keys = {j.source_key: j for j in jobs if j.source_key}
    urls = {sources.canonical(j.url): j for j in jobs}
    seen: set[str] = set()
    stats = {"new": 0, "updated": 0, "unlisted": 0, "duplicates": 0}
    stamp = now().isoformat()
    for raw in rows:
        key = raw["key"]
        url = sources.canonical(raw["url"])
        if key in seen:
            stats["duplicates"] += 1
            continue
        seen.add(key)
        job = keys.get(key)
        by_url = urls.get(url)
        if by_url and by_url.source_key and by_url is not job:
            stats["duplicates"] += 1
            seen.add(by_url.source_key)
            continue
        if not job:
            job = by_url
        fingerprint = hashlib.sha256(
            json.dumps(raw, sort_keys=True).encode()
        ).hexdigest()
        if not job:
            job = Opportunity(owner_id=owner, status="Discovered", notes="")
            db.add(job)
            stats["new"] += 1
            kind = "Discovered"
        elif job.listing.get("fingerprint") != fingerprint or job.listing.get("closed"):
            stats["updated"] += 1
            kind = "Relisted" if job.listing.get("closed") else "Source updated"
        else:
            job.listing = {**job.listing, "retrieved": stamp}
            continue
        manual = bool(
            by_url and not job.source_key or (job.listing or {}).get("manual")
        )
        if not manual:
            for name in ("title", "company", "location", "mode", "experience", "url"):
                setattr(job, name, raw[name])
            job.description = raw["description"][:3000]
            job.skills = ", ".join(raw["required"])[:500]
        job.source_key = key
        job.listing = {
            **raw,
            "manual": manual,
            "fingerprint": fingerprint,
            "retrieved": stamp,
            "closed": False,
        }
        urls[url] = job
        db.flush()
        if kind == "Discovered":
            from app.workflows.events import emit

            emit(db, owner, "career.new", str(job.id))
        event(
            db,
            job,
            kind,
            {
                "source": board.key,
                "url": raw["url"],
                "published": raw["published"],
                "fingerprint": fingerprint,
            },
        )
    for key, j in keys.items():
        if (
            key.startswith(board.key + ":")
            and key not in seen
            and not j.listing.get("closed")
        ):
            j.listing = {**j.listing, "closed": True, "retrieved": stamp}
            event(db, j, "Removed from board", {"source": board.key, "url": j.url})
            stats["unlisted"] += 1
    return stats


def run(db: Session, state: CareerState, scheduled: bool = False) -> Json:
    p = Settings.model_validate_json(state.settings)
    last = state.monitor.get("attempted")
    if (
        last
        and not scheduled
        and now() - datetime.fromisoformat(str(last)) < timedelta(minutes=5)
    ):
        raise HTTPException(429, "Allow five minutes between board checks.")
    results: Json = {}
    retry = state.monitor.get("retry") or []
    if not isinstance(retry, list):
        retry = []
    # If the API just restarted, a manual refresh can win the lock before the
    # worker. In that case it also completes the overdue reporting cycle.
    due = scheduled or (state.next_run is not None and state.next_run <= now())
    daily_at = state.monitor.get("daily_at")
    if due and isinstance(daily_at, str) and datetime.fromisoformat(daily_at) <= now():
        retry = []
    prior_results = state.monitor.get("results")
    if scheduled and retry and isinstance(prior_results, dict):
        results.update(prior_results)
    errors = []
    for board in p.boards:
        if scheduled and retry and board.key not in retry:
            continue
        try:
            rows = sources.fetch(board)
            with db.begin_nested():
                results[board.key] = ingest(db, state.owner_id, board, rows)
        except (sources.FeedError, SQLAlchemyError, ValueError) as exc:
            results[board.key] = {
                "error": str(exc)
                if isinstance(exc, sources.FeedError)
                else "Source could not be saved"
            }
            errors.append(board.key)
    if due:
        failures = int(str(state.monitor.get("failures", 0))) + 1 if retry else 1
        daily = next_run(p)
        state.next_run = daily
        retry_at = now() + timedelta(minutes=15 * failures)
        if errors and failures <= 2 and daily and retry_at < daily:
            state.next_run = retry_at
            state.monitor = {
                "failures": failures,
                "retry": errors,
                "daily_at": daily.isoformat(),
            }
        else:
            state.monitor = {"failures": 0, "retry": []}
    data = snapshot(db, state)
    state.monitor = {
        **state.monitor,
        "attempted": now().isoformat(),
        "results": results,
        "evaluated": len(data["jobs"]),
    }
    if due:
        if p.daily:
            report(db, state, "daily", data)
        local = now().astimezone(ZoneInfo(p.timezone))
        monday = str(local.date() - timedelta(days=local.weekday()))
        if p.weekly and not any(
            r["period"] == "weekly"
            and r["date"] >= monday
            and not (retry and r["date"] == str(local.date()))
            for r in json.loads(state.reports)
        ):
            report(db, state, "weekly", data)
    database.audit(
        db, state.owner_id, "career.sync.partial" if errors else "career.sync.completed"
    )
    db.commit()
    return results


def tick() -> None:
    with Session(database.engine) as db:
        owners = eligible_owners(db)
    for owner in owners:
        try:
            with Session(database.engine) as db:
                database.set_owner(db, owner)
                state = db.scalar(
                    select(CareerState)
                    .where(CareerState.owner_id == owner, CareerState.next_run <= now())
                    .with_for_update(skip_locked=True)
                )
                if state:
                    run(db, state, True)
        except (SQLAlchemyError, ValueError, HTTPException):
            continue
