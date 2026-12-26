"""Small single-process service signals. No URLs, identifiers or request data."""

import json
import logging
from collections import deque
from threading import Lock
from time import monotonic
from typing import Any

from fastapi import APIRouter, Response
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app import database
from app.config import HOSTED, SERVERLESS

router = APIRouter()
log = logging.getLogger("uvicorn.error")
lock = Lock()
latencies: deque[tuple[float, int, int]] = deque(maxlen=2000)
workers: dict[str, float] = {}
problems: dict[str, float] = {}
calls: dict[str, int] = {}
failures: deque[float] = deque(maxlen=100)
started = monotonic()


def event(name: str, **fields: str | int) -> None:
    if HOSTED or name != "request":
        log.info(json.dumps(dict(event=name, **fields), separators=(",", ":")))


def request_sample(method: str, status: int, ms: int) -> None:
    with lock:
        latencies.append((monotonic(), status, ms))
    event(
        "request",
        method=method
        if method in ("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS")
        else "OTHER",
        status=status,
        ms=ms,
    )


def beat(name: str) -> None:
    with lock:
        workers[name] = monotonic()


def signal(name: str, failed: bool) -> None:
    with lock:
        calls[name] = calls.get(name, 0) + 1
        if failed:
            problems[name] = monotonic()
            if name == "workflow":
                failures.append(monotonic())
        elif name != "workflow":
            problems.pop(name, None)
    if failed:
        event("service_failure", service=name)


def worker_state() -> dict[str, bool]:
    with lock:
        return {k: monotonic() - stamp < 240 for k, stamp in workers.items()}


def probe() -> bool:
    try:
        with Session(database.engine) as db:
            db.execute(text("SET LOCAL statement_timeout='2500ms'"))
            return bool(
                db.scalar(
                    text(
                        "SELECT version_num='0012' AND NOT (rolsuper OR rolbypassrls) FROM alembic_version,pg_roles WHERE rolname=current_user"
                    )
                )
            )
    except SQLAlchemyError:
        return False


def ready(db_ok: bool, states: dict[str, bool]) -> bool:
    return (
        db_ok
        and all(states.values())
        and (SERVERLESS or not HOSTED or len(states) == 7)
    )


@router.get("/ready")
def readiness(response: Response) -> dict[str, str]:
    if not ready(probe(), worker_state()):
        response.status_code = 503
        return {"status": "unavailable"}
    return {"status": "ready"}


@router.get("/internal/metrics", include_in_schema=False)
def metrics() -> dict[str, Any]:
    ok = probe()
    states = worker_state()
    with lock:
        now = monotonic()
        window = [(code, ms) for at, code, ms in latencies if now - at < 300]
        counts = dict(calls)
        recent = [k for k, at in problems.items() if now - at < 900]
        failed = sum(now - at < 900 for at in failures)
    p95 = sorted(ms for _, ms in window)[int((len(window) - 1) * 0.95)] if window else 0
    errors = sum(code >= 500 for code, _ in window)
    alerts = [
        k
        for k, bad in {
            "database": not ok,
            "workers": not ready(True, states),
            "error_rate": len(window) >= 10 and errors / len(window) >= 0.05,
            "latency": len(window) >= 10 and p95 > 2500,
            "repeated_workflow_failures": failed >= 3,
        }.items()
        if bad
    ]
    return dict(
        ready=ready(ok, states),
        database=ok,
        workers=states,
        requests=len(window),
        server_errors=errors,
        p95_ms=p95,
        uptime_seconds=int(now - started),
        operations=counts,
        alerts=alerts + recent,
    )
