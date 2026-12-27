"""Bounded per-owner sync. Advance the history cursor only with committed data."""

import asyncio
import json
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from datetime import UTC, datetime, timedelta

from fastapi import FastAPI, HTTPException
from sqlalchemy import delete, select, update
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app import database
from app.auth import now
from app.career import discovery
from app.gate import scheduler
from app.membership import eligible_owners
from app.models import ChatRun, GoogleMail, GoogleReview, GoogleState, Integration
from app.rbi import service as finance

from . import client as google
from . import mail
from .briefing import digest
from .calendar import prefs, retrieve
from .client import GMAIL, Json


def changes(token: str, cursor: Json, older: bool) -> tuple[Json, list[str], bool]:
    if older and not cursor.get("older"):
        raise HTTPException(409, "No older page available.")
    if not older and cursor.get("history"):
        args = {"startHistoryId": cursor["history"], "maxResults": 25}
        if cursor.get("next"):
            args["pageToken"] = cursor["next"]
        try:
            page = google.request(GMAIL + "/history", token=token, params=args)
        except HTTPException as err:
            if err.status_code != 404:
                raise
        else:
            ids = list(
                dict.fromkeys(
                    m["id"]
                    for h in page.get("history", [])
                    for m in h.get("messages", [])
                )
            )
            if len(ids) <= 50:
                cursor["next"] = page.get("nextPageToken")
                if not cursor["next"]:
                    cursor["history"] = page["historyId"]
                return cursor, ids, False
    if not older:
        cursor = {
            "history": google.request(GMAIL + "/profile", token=token)["historyId"]
        }
    params: Json = {"labelIds": "INBOX", "maxResults": 20, "q": "newer_than:30d"}
    if older:
        params["pageToken"] = cursor["older"]
    page = google.request(GMAIL + "/messages", token=token, params=params)
    cursor["older"] = page.get("nextPageToken")
    return (
        cursor,
        list(dict.fromkeys(m["id"] for m in page.get("messages", []))),
        not older,
    )


def update_mail(db: Session, state: GoogleState, token: str, older: bool) -> int:
    cursor, ids, reset = changes(token, json.loads(state.cursor or "{}"), older)
    owner = state.owner_id
    rows = {
        r.remote_id: r
        for r in db.scalars(select(GoogleMail).where(GoogleMail.owner_id == owner))
    }
    if reset:
        for key, stale in rows.items():
            if key not in ids:
                db.delete(stale)
    added = 0
    for key in ids:
        row = rows.get(key)
        try:
            item = mail.fetch(token, key, check_inbox=not reset and not older)
        except HTTPException as err:
            if err.status_code != 404:
                raise
            item = {}
        if "SENT" in item.get("labelIds", []) and item.get("threadId"):
            for old in rows.values():
                facts = json.loads(old.facts)
                if facts["thread"] == item[
                    "threadId"
                ] and old.received.timestamp() * 1000 < int(item["internalDate"]):
                    old.facts = json.dumps({**facts, "answered": True})
        if "INBOX" not in item.get("labelIds", []):
            if row:
                db.delete(row)
            continue
        received, info = mail.parse(item, token)
        if info["important"] and (not row or not row.important):
            from app.workflows.events import emit

            emit(db, owner, "gmail.important", key)
        if not row:
            row = GoogleMail(owner_id=owner, remote_id=key)
            db.add(row)
            added += 1
        row.received = received
        row.category = info["category"]
        row.unread = info["unread"]
        row.important = info["important"]
        row.facts = json.dumps(info)
    state.cursor = json.dumps(cursor)
    db.flush()
    excess = (
        select(GoogleMail.id)
        .where(GoogleMail.owner_id == owner)
        .order_by(GoogleMail.received.desc(), GoogleMail.id)
        .offset(250)
    )
    db.execute(
        delete(GoogleMail).where(
            GoogleMail.owner_id == owner, GoogleMail.id.in_(excess)
        )
    )
    return added


def cleanup(db: Session, state: GoogleState) -> None:
    owner = state.owner_id
    cutoff = now() - timedelta(days=1)
    db.execute(
        update(ChatRun)
        .where(
            ChatRun.owner_id == owner,
            ChatRun.created_at < cutoff,
            ChatRun.details["google_trace"].astext.is_not(None),
        )
        .values(details={"answer": "Google results expired."})
        .execution_options(synchronize_session=False)
    )
    db.execute(
        delete(GoogleMail).where(
            GoogleMail.owner_id == owner,
            GoogleMail.received < now() - timedelta(days=30),
        )
    )
    db.execute(
        delete(GoogleReview).where(
            GoogleReview.owner_id == owner, GoogleReview.expires_at < cutoff
        )
    )
    db.execute(
        update(GoogleReview)
        .where(
            GoogleReview.owner_id == owner,
            GoogleReview.status == "pending",
            GoogleReview.expires_at <= now(),
        )
        .values(status="expired")
    )
    if state.synced and state.synced < cutoff:
        state.events = None
        state.briefing = None
    if state.pending and json.loads(state.pending)["expires"] < now().timestamp():
        state.pending = None


def next_run(state: GoogleState) -> datetime | None:
    p = prefs(state)
    if not p.interval:
        return None
    local = p.local()
    hour, minute = map(int, p.briefing_time.split(":"))
    morning = local.replace(hour=hour, minute=minute, second=0, microsecond=0)
    if morning <= local:
        morning += timedelta(days=1)
    return min(now() + timedelta(minutes=p.interval), morning.astimezone(UTC))


def synchronize(
    db: Session, state: GoogleState, link: Integration, older: bool = False
) -> int:
    owner = state.owner_id
    if state.attempted and now() - state.attempted < timedelta(seconds=5):
        raise HTTPException(429, "Wait five seconds before another sync.")
    state.attempted = now()
    state.next_run = next_run(state)
    p = prefs(state)
    try:
        with db.begin_nested():
            token = google.access(link)
            added = update_mail(db, state, token, older)
            start = p.local().replace(hour=0, minute=0, second=0, microsecond=0)
            state.events = json.dumps(
                retrieve(token, start, start + timedelta(days=14), p.timezone)
            )
            state.synced = now()
            state.failure = None
            cleanup(db, state)
            local = p.local()
            if local.strftime("%H:%M") >= p.briefing_time and json.loads(
                state.briefing or "{}"
            ).get("date") != str(local.date()):
                state.briefing = json.dumps(digest(db, state))
    except (HTTPException, KeyError, ValueError, TypeError, OverflowError) as exc:
        error = (
            exc
            if isinstance(exc, HTTPException)
            else HTTPException(502, "Invalid Google response.")
        )
        state.failure = error.detail
        if error.status_code == 403:
            state.next_run = None
        database.audit(db, owner, "google.sync.failed")
        db.commit()
        raise error from None
    database.audit(db, owner, "google.synced")
    db.commit()
    return added


def tick() -> None:
    with Session(database.engine) as db:
        owners = eligible_owners(db)
    for owner in owners:
        try:
            with Session(database.engine) as db:
                database.set_owner(db, owner)
                state = db.scalar(
                    select(GoogleState)
                    .where(GoogleState.owner_id == owner)
                    .with_for_update(skip_locked=True)
                )
                if state:
                    cleanup(db, state)
                    if (
                        state.next_run
                        and state.next_run <= now()
                        and (link := google.account(db, owner))
                    ):
                        synchronize(db, state, link)
                    db.commit()
        except (HTTPException, SQLAlchemyError):
            continue


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    from app.config import SERVERLESS

    if SERVERLESS:
        yield
        return
    stop = asyncio.Event()

    import os
    from collections.abc import Callable

    from app.developer.service import tick as monitor
    from app.knowledge.worker import worker as index_documents
    from app.operations import beat, signal, workers
    from app.workflows.worker import worker as run_workflows

    workers.clear()

    async def worker(name: str, poll: Callable[[], None]) -> None:
        while not stop.is_set():
            try:
                await asyncio.to_thread(poll)
                beat(name)
            except Exception:
                signal(name, True)
            try:
                await asyncio.wait_for(stop.wait(), 60)
            except TimeoutError:
                continue

    tasks = [
        asyncio.create_task(worker(name, poll))
        for name, poll in (
            ("google", tick),
            ("career", discovery.tick),
            ("gate", scheduler.tick),
            ("rbi", finance.tick),
            ("github", monitor),
        )
    ]
    tasks.append(asyncio.create_task(index_documents(stop)))
    if os.getenv("NEXUS_WORKFLOW_WORKER", "1") == "1":
        tasks.append(asyncio.create_task(run_workflows(stop)))
    try:
        yield
    finally:
        stop.set()
        _, pending = await asyncio.wait(tasks, timeout=75)
        for task in pending:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
        workers.clear()
