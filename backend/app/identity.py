"""Private enrollment and OAuth login. Provider grants are never reused for workspace tools."""

import json
import os
import re
from base64 import urlsafe_b64encode
from hashlib import sha256
from secrets import compare_digest, token_urlsafe
from typing import Literal
from urllib.parse import urlencode
from uuid import UUID

import httpx
import jwt
from cryptography.fernet import InvalidToken
from fastapi import APIRouter, HTTPException, Request, Response
from fastapi.responses import RedirectResponse
from pydantic import Field, SecretStr
from sqlalchemy import delete, select, text
from sqlalchemy.exc import IntegrityError

from app import auth, membership, telegram_login
from app.config import CIPHER, ORIGIN, PUBLIC_API, SECURE_COOKIE
from app.config import COOKIE as SESSION_COOKIE
from app.database import DB, audit, set_owner
from app.models import LoginIdentity, LoginSession, User
from app.schemas import Input, Profile, Register

router = APIRouter(prefix="/v1/auth", tags=["Sign in"])
Provider = Literal["google", "github", "facebook", "linkedin", "sms", "telegram"]
CONNECTIONS = {
    "google": "google-oauth2",
    "github": "github",
    "facebook": "facebook",
    "linkedin": "linkedin",
    "sms": "sms",
}
CALLBACK = "/v1/auth/identity/callback"
COOKIE = "nexus_login_proof"


class Activation(Register):
    invitation: SecretStr


@router.post("/activate", status_code=201)
def activate(data: Activation, db: DB, response: Response) -> Profile:
    expected = os.getenv("NEXUS_ENROLLMENT_HASH", "")
    if not expected or not compare_digest(
        auth.digest(data.invitation.get_secret_value()), expected
    ):
        audit(db, None, "activation.denied")
        db.commit()
        raise HTTPException(403, "Invalid or used invitation.")
    db.execute(text("SELECT pg_advisory_xact_lock(11833922)"))
    if membership.has_private_owner(db):
        raise HTTPException(403, "Invalid or used invitation.")
    return auth.create_account(data, db, response)


class Choice(Input):
    provider: Provider


class SignIn(Choice):
    remember: bool = Field(default=False, strict=True)


class Link(Choice):
    password: SecretStr


def issuer() -> str:
    domain = os.getenv("AUTH0_DOMAIN", "")
    if not re.fullmatch(r"[a-z0-9-]+(?:\.[a-z0-9-]+)*\.auth0\.com", domain) or not (
        os.getenv("AUTH0_CLIENT_ID") and os.getenv("AUTH0_CLIENT_SECRET")
    ):
        return ""
    return "https://" + domain


def options() -> list[str]:
    enabled = {k.strip() for k in os.getenv("AUTH0_CONNECTIONS", "").split(",")}
    result = [k for k in CONNECTIONS if k in enabled] if issuer() else []
    if telegram_login.client_id():
        result.append("telegram")
    return result


@router.get("/identity")
def methods(request: Request, db: DB) -> dict[str, list[str] | bool]:
    # Check the HttpOnly cookie on this same-origin request, including after
    # opening a bookmarked login page or following a link from another site.
    token = request.cookies.get(SESSION_COOKIE)
    if token and re.fullmatch(r"[\w-]{43}", token, re.ASCII):
        try:
            auth.current(request, db, token)
        except HTTPException as exc:
            if exc.status_code == 402:
                return {"enabled": options(), "membership_required": True}
            if exc.status_code != 401:
                raise
        else:
            return {"enabled": options(), "signed_in": True}
    return {"enabled": options()}


@router.get("/identity/links")
def links(active: auth.Active, db: DB) -> dict[str, list[str]]:
    return {
        "enabled": options(),
        "linked": list(
            db.scalars(
                select(LoginIdentity.provider).where(
                    LoginIdentity.owner_id == active.owner_id
                )
            )
        ),
    }


def begin(
    provider: str, response: Response, session: str = "", *, remember: bool = False
) -> dict[str, str]:
    if provider not in options():
        raise HTTPException(503, "This sign-in method is not configured.")
    verifier = token_urlsafe(48)
    state = token_urlsafe(32)
    telegram = provider == "telegram"
    callback_path = telegram_login.CALLBACK if telegram else CALLBACK
    client_id = (
        telegram_login.client_id() if telegram else os.environ["AUTH0_CLIENT_ID"]
    )
    base = telegram_login.ISSUER if telegram else issuer()
    nonce = token_urlsafe(32)
    proof = dict(
        state=state,
        provider=provider,
        verifier=verifier,
        session=session,
        remember=remember,
        issuer=base,
        client_id=client_id,
        nonce=nonce,
    )
    response.set_cookie(
        COOKIE,
        CIPHER.encrypt(json.dumps(proof).encode()).decode(),
        max_age=300,
        httponly=True,
        secure=SECURE_COOKIE,
        samesite="lax",
        path=callback_path,
    )
    query = urlencode(
        dict(
            client_id=client_id,
            redirect_uri=PUBLIC_API + callback_path,
            response_type="code",
            scope="openid phone" if telegram else "openid",
            **(
                {"nonce": nonce}
                if telegram
                else {"connection": CONNECTIONS[provider], "prompt": "login"}
            ),
            state=state,
            code_challenge=urlsafe_b64encode(sha256(verifier.encode()).digest())
            .decode()
            .rstrip("="),
            code_challenge_method="S256",
        )
    )
    return {"url": base + ("/auth?" if telegram else "/authorize?") + query}


@router.post("/identity/start")
def start(choice: SignIn, response: Response) -> dict[str, str]:
    return begin(choice.provider, response, remember=choice.remember)


def confirm(data: Link, active: auth.Active, db: DB) -> None:
    user = db.scalars(select(User).where(User.id == active.owner_id)).one()
    if not auth.verify(user.password_hash, data.password.get_secret_value()):
        audit(db, user.id, "identity.password_denied")
        db.commit()
        raise HTTPException(403, "Check your current password.")


@router.post("/identity/link")
def link(data: Link, active: auth.Active, db: DB, response: Response) -> dict[str, str]:
    confirm(data, active, db)
    result = begin(data.provider, response, active.digest)
    audit(db, active.owner_id, "identity.link_requested")
    db.commit()
    return result


@router.post("/identity/unlink", status_code=204)
def unlink(data: Link, active: auth.Active, db: DB) -> None:
    confirm(data, active, db)
    db.execute(
        delete(LoginIdentity).where(
            LoginIdentity.owner_id == active.owner_id,
            LoginIdentity.provider == data.provider,
        )
    )
    db.execute(
        delete(LoginSession).where(
            LoginSession.owner_id == active.owner_id, LoginSession.id != active.id
        )
    )
    audit(db, active.owner_id, "identity.unlinked")
    db.commit()


def exchange(provider: str, code: str, verifier: str) -> str:
    base = issuer()
    with httpx.Client(timeout=8, trust_env=False, follow_redirects=False) as client:
        response = client.post(
            base + "/oauth/token",
            data=dict(
                grant_type="authorization_code",
                code=code,
                code_verifier=verifier,
                redirect_uri=PUBLIC_API + CALLBACK,
                client_id=os.environ["AUTH0_CLIENT_ID"],
                client_secret=os.environ["AUTH0_CLIENT_SECRET"],
            ),
        )
        response.raise_for_status()
        token = response.json()["access_token"]
        if (
            not isinstance(token, str)
            or not token
            or len(token) > 16384
            or not token.isascii()
            or not token.isprintable()
        ):
            raise ValueError
        info = client.get(
            base + "/userinfo", headers={"Authorization": "Bearer " + token}
        )
        info.raise_for_status()
        subject = info.json()["sub"]
    if (
        not isinstance(subject, str)
        or not subject.startswith(CONNECTIONS[provider] + "|")
        or not subject.partition("|")[2].strip()
        or len(subject) > 512
    ):
        raise ValueError
    return auth.digest(base + "\n" + subject)


@router.get("/identity/callback", response_model=None)
@router.get("/identity/telegram/callback", response_model=None)
def callback(request: Request, db: DB, state: str = "", code: str = "") -> Response:
    response = RedirectResponse(ORIGIN + "/login?identity=failed", 303)
    telegram = request.url.path == telegram_login.CALLBACK
    response.headers["Cache-Control"] = "no-store"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.delete_cookie(
        COOKIE,
        path=request.url.path,
        secure=SECURE_COOKIE,
        httponly=True,
        samesite="lax",
    )
    try:
        proof = json.loads(
            CIPHER.decrypt(request.cookies.get(COOKIE, "").encode(), ttl=300)
        )
        provider = proof["provider"]
        if (
            provider not in options()
            or (provider == "telegram") != telegram
            or proof["issuer"] != (telegram_login.ISSUER if telegram else issuer())
            or proof["client_id"]
            != (
                telegram_login.client_id() if telegram else os.getenv("AUTH0_CLIENT_ID")
            )
            or "error" in request.query_params
            or len(request.query_params.getlist("code")) != 1
            or len(request.query_params.getlist("state")) != 1
            or not code
            or len(code) > 2048
            or not compare_digest(state.encode(), proof["state"].encode())
        ):
            raise ValueError
        fingerprint = (
            telegram_login.exchange(
                code,
                proof["verifier"],
                proof["nonce"],
                PUBLIC_API + telegram_login.CALLBACK,
            )
            if telegram
            else exchange(provider, code, proof["verifier"])
        )
        if proof["session"]:
            session = db.scalar(
                select(LoginSession)
                .where(
                    LoginSession.digest == proof["session"],
                    LoginSession.expires_at > auth.now(),
                    LoginSession.absolute_expiry > auth.now(),
                )
                .with_for_update()
            )
            if (
                not session
                or db.scalar(select(User.role).where(User.id == session.owner_id))
                != "owner"
            ):
                raise ValueError
            set_owner(db, session.owner_id)
            db.add(
                LoginIdentity(
                    owner_id=session.owner_id,
                    provider=provider,
                    fingerprint=fingerprint,
                )
            )
            db.flush()
            audit(db, session.owner_id, "identity.linked")
            db.commit()
            response.headers["location"] = ORIGIN + "/login?identity=linked"
        else:
            db.execute(
                text("SELECT set_config('nexus.identity', :value, true)"),
                {"value": fingerprint},
            )
            owner: UUID | None = db.scalar(
                select(LoginIdentity.owner_id).where(
                    LoginIdentity.fingerprint == fingerprint,
                    LoginIdentity.provider == provider,
                )
            )
            if not owner:
                raise ValueError
            auth.start_session(
                db,
                response,
                owner,
                "identity.login",
                remember=proof.get("remember") is True,
            )
            response.headers["location"] = ORIGIN + "/login?identity=ok"
    except (
        InvalidToken,
        jwt.PyJWTError,
        ValueError,
        KeyError,
        TypeError,
        IntegrityError,
        httpx.HTTPError,
    ):
        db.rollback()
        audit(db, None, "identity.denied")
        db.commit()
    return response
