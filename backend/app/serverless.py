"""Bounded polling for Vercel. Durable work stays in PostgreSQL between calls."""

import asyncio
import os
import secrets
from uuid import UUID

from fastapi import APIRouter, HTTPException, Request
from sqlalchemy import select

from app import auth
from app.career import discovery
from app.database import DB, audit
from app.developer import service as developer
from app.gate import scheduler
from app.google import sync
from app.knowledge import worker as indexer
from app.models import User
from app.operations import signal
from app.rbi import service as finance
from app.workflows import worker

router = APIRouter(include_in_schema=False)


async def advance(owner: UUID) -> None:
    for _ in range(4):
        if not await worker.tick(owner):
            break


@router.post("/v1/maintenance/tick")
async def active_tick(db: DB, active: auth.Active) -> dict[str, bool]:
    owner = active.owner_id
    db.rollback()
    await advance(owner)
    await indexer.tick(owner)
    return {"checked": True}


@router.get("/internal/daily")
async def daily(request: Request, db: DB) -> dict[str, bool]:
    secret = os.getenv("CRON_SECRET", "")
    if len(secret) < 32 or not secrets.compare_digest(
        request.headers.get("authorization", "").encode(), ("Bearer " + secret).encode()
    ):
        raise HTTPException(404, "Not found.")
    owners = list(db.scalars(select(User.id).where(User.role == "owner")))
    db.rollback()
    if not owners:
        return {"checked": False}
    failed = False
    for poll in [
        sync.tick,
        discovery.tick,
        scheduler.tick,
        finance.tick,
        developer.tick,
    ]:
        try:
            await asyncio.to_thread(poll)
        except Exception:
            failed = True
    for owner in owners:
        await advance(owner)
        await indexer.tick(owner)
    signal("daily", failed)
    audit(db, None, "daily.failed" if failed else "daily.completed")
    db.commit()
    if failed:
        raise HTTPException(503, "One or more scheduled checks failed.")
    return {"checked": True}
