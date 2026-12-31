from typing import Annotated
from urllib.parse import unquote

import anyio
from fastapi import FastAPI, Header, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import ValidationError
from starlette.middleware.trustedhost import TrustedHostMiddleware

from app import auth, billing, dashboard, guards, identity, practice, workspace
from app.agents.research import DocumentError, SearchRequest, SearchResult
from app.career.api import router as career_router
from app.config import ORIGIN, SERVERLESS, TRUSTED
from app.coordinator import chat_router, dispatch
from app.developer import api as developer
from app.gate.api import router as gate_router
from app.google import api, sync
from app.knowledge.api import router as knowledge_router
from app.operations import router as operations_router
from app.rbi.api import router as finance_router
from app.workflows.api import router as workflow_router

MAX_BYTES = 5 * 1024 * 1024
app = FastAPI(
    title="NEXUS AI",
    version="0.12.0",
    lifespan=sync.lifespan,
    docs_url=None,
    redoc_url=None,
    description="Send X-Nexus-Request: 1 on writes. Register or login to obtain the session cookie.",
)
guards.install(app)
app.include_router(operations_router)
app.include_router(auth.router)
app.include_router(billing.router)
app.include_router(identity.router)
if SERVERLESS:
    from app import serverless

    app.include_router(serverless.router)
app.include_router(workflow_router)
app.include_router(developer.router)
app.include_router(developer.hooks)
app.include_router(api.router)
app.include_router(career_router)
app.include_router(gate_router)
app.include_router(finance_router)
app.include_router(knowledge_router)
app.include_router(workspace.router)
app.include_router(dashboard.router)
app.include_router(practice.router)
app.include_router(chat_router)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[ORIGIN],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE"],
    allow_headers=[
        "Content-Type",
        "X-Filename",
        "X-Query",
        "X-Nexus-Request",
        "X-Nexus-Delete",
    ],
)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=TRUSTED)
slots = anyio.CapacityLimiter(2)


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post(
    "/v1/research/search",
    openapi_extra={
        "requestBody": {
            "required": True,
            "content": {
                "application/pdf": {"schema": {"type": "string", "format": "binary"}}
            },
        }
    },
)
async def research(
    request: Request,
    response: Response,
    active: auth.Active,
    x_filename: Annotated[str, Header()],
    x_query: Annotated[str, Header()],
) -> SearchResult:
    if request.headers.get("content-type") != "application/pdf":
        raise HTTPException(415, "Choose a PDF file.")
    try:
        params = SearchRequest(
            filename=unquote(x_filename).replace("\\", "/").split("/")[-1],
            query=unquote(x_query),
        )
    except ValidationError as exc:
        raise HTTPException(
            422, "Check the filename and enter 1–200 characters."
        ) from exc

    try:
        slots.acquire_nowait()
    except anyio.WouldBlock as exc:
        raise HTTPException(429, "Search is busy. Try again shortly.") from exc
    try:
        data = bytearray()
        async for chunk in request.stream():
            if len(data) + len(chunk) > MAX_BYTES:
                raise HTTPException(413, "Choose a PDF up to 5 MiB.")
            data.extend(chunk)
        if not data.startswith(b"%PDF-"):
            raise HTTPException(415, "This file has no PDF header.")
        response.headers["Cache-Control"] = "no-store"
        return await dispatch("research.search", params, bytes(data))
    except DocumentError as exc:
        raise HTTPException(422, str(exc)) from exc
    except TimeoutError as exc:
        raise HTTPException(504, "Search timed out. Try a shorter PDF.") from exc
    except anyio.BrokenWorkerProcess as exc:
        raise HTTPException(503, "PDF worker unavailable. Try again.") from exc
    finally:
        slots.release()
