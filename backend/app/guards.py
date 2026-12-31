"""Local, single-process request limits and safe API errors."""

from collections import deque
from ipaddress import ip_address
from secrets import compare_digest
from time import monotonic

from fastapi import FastAPI, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError
from starlette.middleware.base import RequestResponseEndpoint

from app.config import GATEWAY_KEY, HOSTED, ORIGIN, RATE_LIMIT, SERVERLESS
from app.operations import request_sample

windows: dict[tuple[str, bool], deque[float]] = {}


def limited(request: Request) -> bool:
    local_ip = request.client.host if request.client else "unknown"
    if HOSTED and (source := request.headers.get("x-real-ip")):
        # Hosted API has no published port. The edge overwrites this header.
        try:
            local_ip = str(ip_address(source))
        except ValueError:
            return True
    auth = request.url.path in (
        "/v1/auth/login",
        "/v1/auth/register",
        "/v1/auth/trial",
        "/v1/billing/checkout",
        "/v1/auth/password",
        "/v1/auth/activate",
        "/v1/auth/identity/start",
        "/v1/auth/identity/link",
        "/v1/auth/identity/unlink",
        "/v1/auth/identity/callback",
        "/v1/auth/identity/telegram/callback",
    )
    current = monotonic()
    if len(windows) >= 4096 and (local_ip, auth) not in windows:
        for key, times in list(windows.items()):
            if not times or current - times[-1] > 60:
                windows.pop(key, None)
        if len(windows) >= 4096:
            return True
    history = windows.setdefault((local_ip, auth), deque())
    while history and history[0] <= current - 60:
        history.popleft()
    if len(history) >= (20 if auth else RATE_LIMIT):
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
        path = request.url.path
        if SERVERLESS:
            if path not in {
                "/health",
                "/ready",
                "/internal/daily",
                "/hooks/github",
                "/hooks/razorpay",
            } and (
                not path.startswith("/v1/")
                or not compare_digest(
                    request.headers.get("x-nexus-gateway", "").encode(),
                    GATEWAY_KEY.encode(),
                )
            ):
                return error(404, "Not found.")
            if path == "/v1/auth/register":
                return error(403, "Registration is closed.")
        if (
            HOSTED
            and request.method == "DELETE"
            and path.startswith(
                (
                    "/v1/career/resumes/",
                    "/v1/knowledge/documents/",
                    "/v1/gate/materials/",
                )
            )
            and request.headers.get("x-nexus-delete") != path.rsplit("/", 1)[-1]
        ):
            return error(403, "Explicit file deletion confirmation required.")
        if (
            HOSTED
            and not SERVERLESS
            and request.url.path.startswith("/internal/")
            and request.headers.get("x-real-ip")
        ):
            return error(404, "Not found.")
        if request.url.path.startswith("/hooks/") and limited(request):
            return error(429, "Too many requests. Try again in a minute.")
        if request.url.path.startswith("/v1/"):
            if request.headers.get("origin", ORIGIN) != ORIGIN:
                return error(403, "Origin not allowed.")
            if request.method not in ("GET", "HEAD", "OPTIONS"):
                if request.headers.get("x-nexus-request") != "1":
                    return error(403, "Missing request header.")
                if request.method != "DELETE" and request.url.path not in (
                    "/v1/research/search",
                    "/v1/dashboard/tests/material",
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
                                "/v1/dashboard/tests",
                            )
                        )
                        else 16384
                    )
                    if not size.isdecimal() or len(size) > 5 or int(size) > limit:
                        return error(413, "Request exceeds the allowed JSON size.")
            if limited(request):
                return error(429, "Too many requests. Try again in a minute.")
        return await call_next(request)

    @app.middleware("http")
    async def observe(request: Request, call_next: RequestResponseEndpoint) -> Response:
        start = monotonic()
        try:
            response = await call_next(request)
        except Exception:
            response = error(500, "Request could not be completed.")
        request_sample(
            request.method, response.status_code, round((monotonic() - start) * 1000)
        )
        response.headers["Cache-Control"] = "no-store"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-Content-Type-Options"] = "nosniff"
        return response
