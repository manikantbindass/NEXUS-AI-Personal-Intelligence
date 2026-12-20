"""Local, single-process request limits and safe API errors."""

from collections import deque
from time import monotonic

from fastapi import FastAPI, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError
from starlette.middleware.base import RequestResponseEndpoint

from app.config import ORIGIN

windows: dict[tuple[str, bool], deque[float]] = {}


def limited(request: Request) -> bool:
    local_ip = request.client.host if request.client else "unknown"
    auth = request.url.path in (
        "/v1/auth/login",
        "/v1/auth/register",
        "/v1/auth/password",
    )
    current = monotonic()
    history = windows.setdefault((local_ip, auth), deque())
    while history and history[0] <= current - 60:
        history.popleft()
    if len(history) >= (20 if auth else 180):
        return True
    history.append(current)
    return False


def error(status: int, detail: str) -> JSONResponse:
    return JSONResponse(
        {"detail": detail}, status_code=status, headers={"Cache-Control": "no-store"}
    )


def install(app: FastAPI) -> None:
    @app.exception_handler(RequestValidationError)
    async def validation(request: Request, exc: RequestValidationError) -> Response:
        # FastAPI's default errors can echo passwords and other input values.
        return error(422, "Check the supplied fields and their format.")

    @app.exception_handler(SQLAlchemyError)
    async def database_error(request: Request, exc: SQLAlchemyError) -> Response:
        return error(503, "Database unavailable. Try again later.")

    @app.middleware("http")
    async def guard(request: Request, call_next: RequestResponseEndpoint) -> Response:
        if request.url.path.startswith("/v1/"):
            if request.headers.get("origin", ORIGIN) != ORIGIN:
                return error(403, "Origin not allowed.")
            if request.method not in ("GET", "HEAD", "OPTIONS"):
                if request.headers.get("x-nexus-request") != "1":
                    return error(403, "Missing request header.")
                if request.method != "DELETE" and request.url.path not in (
                    "/v1/research/search",
                    "/v1/career/resumes",
                    "/v1/gate/notes/file",
                    "/v1/knowledge/documents",
                ):
                    size = request.headers.get("content-length", "")
                    limit = (
                        65536
                        if request.url.path.startswith(
                            (
                                "/v1/career/resumes/",
                                "/v1/gate/",
                                "/v1/rbi/",
                                "/v1/workflows",
                            )
                        )
                        else 16384
                    )
                    if not size.isdecimal() or len(size) > 5 or int(size) > limit:
                        return error(413, "Request exceeds the allowed JSON size.")
            if limited(request):
                return error(429, "Too many requests. Try again in a minute.")
        response = await call_next(request)
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        return response
