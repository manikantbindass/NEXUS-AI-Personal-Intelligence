import json
from base64 import urlsafe_b64encode
from hashlib import sha256
from hmac import compare_digest
from secrets import token_urlsafe
from time import time
from urllib.parse import urlencode
from uuid import UUID

from cryptography.fernet import InvalidToken
from fastapi import APIRouter, HTTPException, Request, Response
from fastapi.responses import RedirectResponse
from sqlalchemy import delete, select, update

from app.auth import Active, now
from app.config import CIPHER, ORIGIN, SECURE_COOKIE
from app.database import DB, audit, set_owner
from app.models import (
    ChatRun,
    GoogleMail,
    GoogleReview,
    GoogleState,
    Integration,
    LoginSession,
)
from app.schemas import Input

from . import client as google

router = APIRouter(prefix="/v1/google", tags=["Google"])
COOKIE = "nexus_oauth"
PATH = "/v1/google/callback"


class Connect(Input):
    review: UUID | None = None


@router.post("/connect")
def connect(
    data: Connect, response: Response, db: DB, active: Active
) -> dict[str, str]:
    client = google.client_id()
    owner = active.owner_id
    state = google.state_for(db, owner, True)
    if not state:
        state = GoogleState(owner_id=owner)
        db.add(state)
    scopes = google.READ.copy()
    if data.review:
        review = db.scalar(
            select(GoogleReview).where(
                GoogleReview.owner_id == owner,
                GoogleReview.id == data.review,
                GoogleReview.status == "pending",
                GoogleReview.expires_at > now(),
            )
        )
        link = google.account(db, owner)
        if not link or not review:
            raise HTTPException(
                409, "Prepare a current review before requesting write access."
            )
        scopes.update(json.loads(link.credential)["scopes"])
        scopes.add(google.WRITE[review.action])
    nonce = token_urlsafe(32)
    verifier = token_urlsafe(64)
    challenge = (
        urlsafe_b64encode(sha256(verifier.encode()).digest()).decode().rstrip("=")
    )
    state.pending = json.dumps(
        {
            "state": nonce,
            "verifier": verifier,
            "session": str(active.id),
            "scopes": sorted(scopes),
            "expires": time() + 600,
        }
    )
    audit(db, owner, "google.authorization.started")
    db.commit()
    # The main cookie stays Strict. This callback-only proof cannot authenticate any API.
    proof = CIPHER.encrypt(f"{owner}:{nonce}".encode()).decode()
    response.set_cookie(
        COOKIE,
        proof,
        max_age=600,
        path=PATH,
        secure=SECURE_COOKIE,
        httponly=True,
        samesite="lax",
    )
    return {
        "url": "https://accounts.google.com/o/oauth2/v2/auth?"
        + urlencode(
            {
                "client_id": client,
                "redirect_uri": google.CALLBACK,
                "response_type": "code",
                "access_type": "offline",
                "prompt": "consent",
                "scope": " ".join(sorted(scopes)),
                "state": nonce,
                "code_challenge": challenge,
                "code_challenge_method": "S256",
            }
        )
    }


def finish(result: str) -> RedirectResponse:
    response = RedirectResponse(
        f"{ORIGIN}/google-return?google={result}",
        303,
        headers={"Referrer-Policy": "no-referrer"},
    )
    response.delete_cookie(COOKIE, path=PATH)
    return response


@router.get("/callback")
def callback(
    request: Request, db: DB, state: str = "", code: str = "", error: str = ""
) -> RedirectResponse:
    invalid = HTTPException(400, "Invalid or expired Google authorization.")
    try:
        key, nonce = (
            CIPHER.decrypt(request.cookies.get(COOKIE, "").encode(), ttl=600)
            .decode()
            .split(":")
        )
        owner = UUID(key)
    except (InvalidToken, ValueError):
        raise invalid from None
    if not compare_digest(nonce.encode(), state.encode()):
        raise invalid
    set_owner(db, owner)
    record = google.state_for(db, owner, True)
    if not record or not record.pending:
        raise invalid
    pending = json.loads(record.pending)
    session = db.scalar(
        select(LoginSession).where(
            LoginSession.owner_id == owner, LoginSession.id == UUID(pending["session"])
        )
    )
    if (
        not session
        or min(session.expires_at, session.absolute_expiry) <= now()
        or pending["expires"] <= time()
        or not compare_digest(nonce, pending["state"])
    ):
        raise invalid
    record.pending = None
    if error or not code:
        audit(db, owner, "google.authorization.denied")
        db.commit()
        return finish("denied")
    link = google.account(db, owner)
    previous = json.loads(link.credential) if link else {}
    try:
        saved = google.exchange(
            {
                "code": code,
                "code_verifier": pending["verifier"],
                "redirect_uri": google.CALLBACK,
                "grant_type": "authorization_code",
            },
            set(pending["scopes"]),
            previous,
        )
        profile = google.request(google.GMAIL + "/profile", token=saved["access"])
        email = profile["emailAddress"]
        if not email or (link and email != previous["email"]):
            raise invalid
        saved["email"] = email
    except (HTTPException, KeyError, ValueError, TypeError):
        audit(db, owner, "google.authorization.failed")
        db.commit()
        return finish("failed")
    if not link:
        link = Integration(owner_id=owner, provider="google")
        db.add(link)
    link.credential = json.dumps(saved)
    if record.failure and record.preferences.get("interval"):
        record.next_run = now()
    record.failure = None
    audit(db, owner, "google.connected")
    db.commit()
    return finish("connected")


@router.delete("/disconnect")
def disconnect(db: DB, active: Active) -> dict[str, bool]:
    owner = active.owner_id
    record, link = google.require(db, owner)
    revoked = True
    try:
        google.request(
            google.REVOKE, form={"token": json.loads(link.credential)["refresh"]}
        )
    except HTTPException:
        revoked = False
    db.execute(delete(GoogleMail).where(GoogleMail.owner_id == owner))
    db.execute(delete(GoogleReview).where(GoogleReview.owner_id == owner))
    db.execute(
        update(ChatRun)
        .where(
            ChatRun.owner_id == owner,
            ChatRun.details["google_trace"].astext.is_not(None),
        )
        .values(details={"answer": "Google disconnected."})
        .execution_options(synchronize_session=False)
    )
    db.delete(record)
    db.delete(link)
    audit(
        db, owner, "google.disconnected" if revoked else "google.revocation.unconfirmed"
    )
    db.commit()
    return {"revoked": revoked}
