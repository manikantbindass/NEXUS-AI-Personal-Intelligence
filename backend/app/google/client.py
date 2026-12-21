"""Fixed Google endpoints. No redirects, retries or provider errors in responses."""

import json
import os
from time import time
from typing import Any
from uuid import UUID

import httpx
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import PUBLIC_API
from app.models import GoogleState, Integration

CALLBACK = PUBLIC_API + "/v1/google/callback"
TOKEN = "https://oauth2.googleapis.com/token"
REVOKE = "https://oauth2.googleapis.com/revoke"
GMAIL = "https://gmail.googleapis.com/gmail/v1/users/me"
EVENTS = "https://www.googleapis.com/calendar/v3/calendars/primary/events"
PREFIX = "https://www.googleapis.com/auth/"
READ = {PREFIX + "gmail.readonly", PREFIX + "calendar.events.owned.readonly"}
WRITE = {"send": PREFIX + "gmail.send", "create": PREFIX + "calendar.events.owned"}
Json = dict[str, Any]


def configured() -> bool:
    return bool(
        os.getenv("GOOGLE_CLIENT_ID")
        and os.getenv("GOOGLE_CLIENT_SECRET")
        and os.getenv("GOOGLE_REDIRECT_URI", CALLBACK) == CALLBACK
    )


def client_id() -> str:
    if not configured():
        raise HTTPException(
            503, "Configure the Google web client and exact callback URI first."
        )
    return os.environ["GOOGLE_CLIENT_ID"]


def state_for(db: Session, owner: UUID, lock: bool = False) -> GoogleState | None:
    stmt = select(GoogleState).where(GoogleState.owner_id == owner)
    return db.scalar(
        stmt.with_for_update().execution_options(populate_existing=True)
        if lock
        else stmt
    )


def linked(db: Session, owner: UUID) -> bool:
    return (
        db.scalar(
            select(Integration.id).where(
                Integration.owner_id == owner, Integration.provider == "google"
            )
        )
        is not None
    )


def account(db: Session, owner: UUID) -> Integration | None:
    return db.scalar(
        select(Integration)
        .where(Integration.owner_id == owner, Integration.provider == "google")
        .execution_options(populate_existing=True)
    )


def require(db: Session, owner: UUID) -> tuple[GoogleState, Integration]:
    state = state_for(db, owner, True)
    link = account(db, owner)
    if not link or not state:
        raise HTTPException(409, "Connect Google in Settings first.")
    return state, link


def transport() -> httpx.Client:
    return httpx.Client(timeout=10, trust_env=False)


def request(
    url: str,
    *,
    token: str = "",
    params: Json | None = None,
    form: Json | None = None,
    body: Json | None = None,
) -> Json:
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    try:
        with (
            transport() as client,
            client.stream(
                "POST" if body or form else "GET",
                url,
                params=params,
                data=form,
                json=body,
                headers=headers,
            ) as response,
        ):
            status = response.status_code
            from app.operations import signal

            signal("google_api", status >= 500)
            if status in (401, 403):
                signal("google_access", True)
            if status == 429:
                raise HTTPException(429, "Google rate limit reached. Try again later.")
            if status == 404:
                raise HTTPException(404, "Google resource no longer available.")
            if status in (401, 403) or (url == TOKEN and status == 400):
                raise HTTPException(
                    403,
                    "Google authorization failed. Reconnect or check API permissions.",
                )
            if not 200 <= status < 300:
                raise HTTPException(502, "Google request failed.")
            if url == REVOKE:
                return {}
            data = bytearray()
            for part in response.iter_bytes(65536):
                data.extend(part)
                if len(data) > 4 * 1024 * 1024:
                    raise HTTPException(413, "Google response too large.")
            parsed = json.loads(data)
            if isinstance(parsed, dict):
                return parsed
    except (httpx.HTTPError, ValueError, RecursionError):
        pass
    raise HTTPException(502, "Google unavailable or returned invalid data.")


def exchange(fields: Json, scopes: set[str], previous: Json) -> Json:
    data = request(
        TOKEN,
        form={
            **fields,
            "client_id": client_id(),
            "client_secret": os.environ["GOOGLE_CLIENT_SECRET"],
        },
    )
    granted = set(data.get("scope", "").split())
    if WRITE["create"] in granted:
        granted.add(PREFIX + "calendar.events.owned.readonly")
    if not scopes.issubset(granted) or not data.get("access_token"):
        raise HTTPException(403, "Required Google permissions were not granted.")
    refresh = data.get("refresh_token") or previous.get("refresh")
    if not refresh:
        raise HTTPException(403, "Offline access required. Reauthorize Google.")
    return {
        **previous,
        "access": data["access_token"],
        "expires": time() + int(data.get("expires_in", 3600)),
        "refresh": refresh,
        "scopes": sorted(scopes),
    }


def access(link: Integration, action: str = "") -> str:
    client_id()
    saved = json.loads(link.credential)
    if action and WRITE[action] not in saved["scopes"]:
        raise HTTPException(
            403, "Grant this action's additional Google permission first."
        )
    if saved["expires"] <= time() + 90:
        saved = exchange(
            {"refresh_token": saved["refresh"], "grant_type": "refresh_token"},
            set(saved["scopes"]),
            saved,
        )
        link.credential = json.dumps(saved)
    return str(saved["access"])
