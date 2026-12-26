"""One server-side poller per enabled API or dedicated worker process."""

import asyncio
import logging
import os
from uuid import UUID

from sqlalchemy.orm import Session

from app import database
from app.auth import now
from app.membership import allowed, eligible_owners

from . import engine

log = logging.getLogger(__name__)


def owners() -> list[UUID]:
    with Session(database.engine) as db:
        return eligible_owners(db)


def prepare(owner: UUID) -> engine.Wave | None:
    with Session(database.engine) as db, db.begin():
        database.set_owner(db, owner)
        if not allowed(db, owner):
            return None
        engine.schedule(db, owner, now())
    with Session(database.engine) as db, db.begin():
        database.set_owner(db, owner)
        return engine.claim(db, owner)


async def tick(owner: UUID) -> bool:
    wave = await asyncio.to_thread(prepare, owner)
    if not wave:
        return False
    results = await asyncio.gather(*(engine.perform(wave, i) for i in wave.indices))
    await asyncio.to_thread(engine.publish, wave, list(results))
    return True


async def worker(stop: asyncio.Event) -> None:
    from app.operations import beat, signal

    try:
        interval = max(1, min(60, int(os.getenv("NEXUS_WORKFLOW_SECONDS", "5"))))
    except ValueError:
        log.warning("workflow_poll_interval_invalid")
        interval = 5
    while not stop.is_set():
        busy = False
        try:
            for owner in await asyncio.to_thread(owners):
                if stop.is_set():
                    break
                try:
                    busy = await tick(owner) or busy
                except Exception:
                    signal("dispatch", True)
                    log.warning("workflow_poll_failed", extra={"stage": "dispatch"})
            beat("scheduler")
        except Exception:
            log.warning("workflow_database_unavailable")
        try:
            await asyncio.wait_for(stop.wait(), 0.1 if busy else interval)
        except TimeoutError:
            pass


async def main() -> None:
    await worker(asyncio.Event())


if __name__ == "__main__":
    asyncio.run(main())
