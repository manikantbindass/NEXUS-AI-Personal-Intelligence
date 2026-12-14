"""FastAPI entry point for typed chat plans and isolated PDF dispatch."""

import logging
from uuid import uuid4

import anyio
from anyio import to_process

from app.agents.research import SearchRequest, SearchResult, search
from app.orchestration.chat import router as chat_router

__all__ = ["dispatch", "chat_router"]

log = logging.getLogger("uvicorn.error")


async def dispatch(action: str, request: SearchRequest, pdf: bytes) -> SearchResult:
    if action != "research.search":
        raise PermissionError("Action is not enabled.")
    run_id = uuid4()
    log.info("run=%s action=research.search status=started", run_id)
    try:
        with anyio.fail_after(20):
            result = await to_process.run_sync(search, request, pdf, cancellable=True)
    except Exception:
        log.warning("run=%s status=failed", run_id)
        raise
    log.info("run=%s status=completed citations=%s", run_id, len(result.citations))
    return result
