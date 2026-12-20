"""GitHub App user authorization. Credentials and callback proof never enter chat."""

import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import time
from typing import Any
from urllib.parse import urlencode
from uuid import UUID

import httpx
from cryptography.fernet import InvalidToken
from fastapi import APIRouter, HTTPException, Request, Response
from fastapi.responses import RedirectResponse
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.auth import Active, now
from app.config import CIPHER, ORIGIN, PUBLIC_API, SECURE_COOKIE
from app.database import DB, audit, set_owner
from app.models import GitRepository, Integration, LoginSession

router = APIRouter(prefix="/v1/github", tags=["GitHub"])
CALLBACK = "/v1/github/callback"
COOKIE = "nexus_git_callback"
API = "https://api.github.com"
TOKEN = "https://github.com/login/oauth/access_token"
JSON = dict[str, Any]


def options() -> JSON:
    return {
        "client_id": os.getenv("GITHUB_CLIENT_ID", ""),
        "client_secret": os.getenv("GITHUB_CLIENT_SECRET", ""),
    }


def configured() -> bool:
    return all(options().values())


def redirect() -> str:
    return PUBLIC_API + CALLBACK


def link(
    db: Session, owner: UUID, provider: str = "github", lock: bool = False
) -> Integration | None:
    stmt = select(Integration).where(
        Integration.owner_id == owner, Integration.provider == provider
    )
    return db.scalar(stmt.with_for_update() if lock else stmt)


def failure() -> HTTPException:
    return HTTPException(
        502, "GitHub request failed. Check permissions or try again later."
    )


def fetch(
    client: httpx.Client, url: str, token: str = "", method: str = "GET", **kwargs: Any
) -> Any:
    headers = {
        "Accept": "application/json" if url == TOKEN else "application/vnd.github+json"
    }
    if token:
        headers["Authorization"] = "Bearer " + token
    try:
        with client.stream(method, url, headers=headers, **kwargs) as r:
            from app.operations import signal

            signal("github_api", r.status_code >= 500)
            if r.status_code in (401, 403):
                signal("github_access", True)
            if r.status_code == 429 or (
                r.status_code == 403
                and (
                    r.headers.get("x-ratelimit-remaining") == "0"
                    or "retry-after" in r.headers
                )
            ):
                raise HTTPException(
                    429, "GitHub rate limit reached. Wait before retrying."
                )
            if r.status_code in (401, 403, 404):
                raise HTTPException(
                    404 if r.status_code == 404 else 403,
                    "GitHub access unavailable. Check the installation and authorization.",
                )
            if r.status_code == 204:
                return {}
            if r.status_code != 200:
                raise failure()
            buf = bytearray()
            for part in r.iter_bytes(65536):
                buf.extend(part)
                if len(buf) > 3_000_000:
                    raise failure()
            obj = json.loads(buf)
            if not isinstance(obj, (dict, list)):
                raise failure()
            return obj
    except (httpx.HTTPError, ValueError, RecursionError):
        raise failure() from None


def transport() -> httpx.Client:
    return httpx.Client(timeout=8, follow_redirects=False, trust_env=False)


def grant(client: httpx.Client, **params: str) -> JSON:
    raw = fetch(client, TOKEN, method="POST", data={**options(), **params})
    if (
        not isinstance(raw, dict)
        or not raw.get("access_token")
        or not raw.get("refresh_token")
        or not isinstance(raw.get("expires_in"), int)
    ):
        raise HTTPException(
            403, "Authorize again with expiring GitHub App user tokens enabled."
        )
    return {
        "token": raw["access_token"],
        "refresh": raw["refresh_token"],
        "expires": time.time() + raw["expires_in"],
    }


def access(db: Session, owner: UUID, client: httpx.Client) -> JSON:
    row = link(db, owner, lock=True)
    if not row or not configured():
        raise HTTPException(409, "Connect your GitHub App first.")
    auth: JSON = json.loads(row.credential)
    if auth["expires"] <= time.time() + 120:
        auth.update(
            grant(client, grant_type="refresh_token", refresh_token=auth["refresh"])
        )
        row.credential = json.dumps(auth)
        audit(db, owner, "github.refreshed")
        # Persist rotated credentials even if the subsequent read fails.
        db.commit()
        set_owner(db, owner)
        if not link(db, owner, lock=True):
            raise HTTPException(409, "GitHub disconnected.")
    return auth


@router.post("/connect")
def connect(db: DB, active: Active, response: Response) -> dict[str, str]:
    owner = active.owner_id
    if not configured() or link(db, owner):
        raise HTTPException(
            409, "Configure the GitHub App and disconnect any previous account first."
        )
    nonce = secrets.token_urlsafe(32)
    verifier = secrets.token_urlsafe(48)
    challenge = (
        base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest())
        .decode()
        .rstrip("=")
    )
    pending = link(db, owner, "github.pending", True) or Integration(
        owner_id=owner, provider="github.pending"
    )
    pending.credential = json.dumps([nonce, verifier, str(active.id)])
    db.add(pending)
    audit(db, owner, "github.started")
    db.commit()
    response.set_cookie(
        COOKIE,
        CIPHER.encrypt(f"{owner}:{nonce}".encode()).decode(),
        max_age=600,
        path=CALLBACK,
        httponly=True,
        samesite="lax",
        secure=SECURE_COOKIE,
    )
    return {
        "url": "https://github.com/login/oauth/authorize?"
        + urlencode(
            dict(
                client_id=options()["client_id"],
                redirect_uri=redirect(),
                state=nonce,
                scope="offline_access",
                code_challenge=challenge,
                code_challenge_method="S256",
            )
        )
    }


@router.get("/callback")
def callback(
    request: Request, db: DB, state: str = "", code: str = ""
) -> RedirectResponse:
    invalid = HTTPException(400, "Invalid or expired GitHub authorization.")
    try:
        uid, nonce = (
            CIPHER.decrypt(request.cookies.get(COOKIE, "").encode(), ttl=600)
            .decode()
            .split(":")
        )
        owner = UUID(uid)
    except (ValueError, InvalidToken):
        raise invalid from None
    if not hmac.compare_digest(nonce.encode(), state.encode()):
        raise invalid
    set_owner(db, owner)
    pending = link(db, owner, "github.pending", True)
    if not pending or link(db, owner):
        raise invalid
    saved, verifier, sid = json.loads(pending.credential)
    session = db.get(LoginSession, UUID(sid))
    if (
        saved != nonce
        or not session
        or session.owner_id != owner
        or min(session.expires_at, session.absolute_expiry) <= now()
    ):
        raise invalid
    db.delete(pending)
    result = "failed"
    if code and configured():
        try:
            with transport() as client:
                creds = grant(
                    client, code=code, code_verifier=verifier, redirect_uri=redirect()
                )
                user = fetch(client, API + "/user", creds["token"])
                if not re.fullmatch(r"[a-zA-Z0-9_-]{1,100}", user["login"]):
                    raise invalid
                creds.update(login=user["login"], user=user["id"])
                db.add(
                    Integration(
                        owner_id=owner, provider="github", credential=json.dumps(creds)
                    )
                )
                result = "connected"
        except (HTTPException, KeyError, TypeError):
            pass
    audit(db, owner, "github." + result)
    db.commit()
    response = RedirectResponse(
        ORIGIN + "/github-return?status=" + result,
        303,
        headers={"Referrer-Policy": "no-referrer"},
    )
    response.delete_cookie(COOKIE, path=CALLBACK)
    return response


@router.delete("/connection")
def disconnect(db: DB, active: Active) -> dict[str, bool]:
    owner = active.owner_id
    revoked = False
    row = link(db, owner, lock=True)
    if row and configured():
        try:
            with transport() as client:
                auth = access(db, owner, client)
                cfg = options()
                fetch(
                    client,
                    API + "/applications/" + cfg["client_id"] + "/grant",
                    method="DELETE",
                    auth=(cfg["client_id"], cfg["client_secret"]),
                    json={"access_token": auth["token"]},
                )
                revoked = True
        except HTTPException:
            pass
    db.execute(delete(GitRepository).where(GitRepository.owner_id == owner))
    db.execute(
        delete(Integration).where(
            Integration.owner_id == owner,
            Integration.provider.in_(["github", "github.pending"]),
        )
    )
    audit(db, owner, "github.revoked" if revoked else "github.disconnected_locally")
    db.commit()
    return {"revoked": revoked}
