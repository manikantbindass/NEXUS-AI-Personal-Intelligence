"""Opaque login sessions, account management and request authentication."""

import os
from datetime import UTC, datetime, timedelta
from hashlib import sha256
from secrets import token_urlsafe
from typing import Annotated
from uuid import UUID

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import APIRouter, Depends, HTTPException, Request, Response, Security
from fastapi.security import APIKeyCookie
from sqlalchemy import delete, func, select, text
from sqlalchemy.dialects.postgresql import insert

from app import membership
from app.config import COOKIE, HOSTED, SECURE_COOKIE
from app.database import DB, audit, set_owner
from app.models import Integration, LoginSession, User, UserProfile
from app.schemas import Contact, Login, PasswordChange, Profile, ProfileUpdate, Register

router = APIRouter(prefix="/v1", tags=["Account"])
hasher = PasswordHasher()
dummy_hash = hasher.hash(token_urlsafe(32))
cookie = APIKeyCookie(name=COOKIE, auto_error=False)
LIFETIME = timedelta(hours=8)
WINDOW = timedelta(minutes=30)
REMEMBERED = timedelta(days=30)


def now() -> datetime:
    return datetime.now(UTC)


def digest(token: str) -> str:
    return sha256(token.encode()).hexdigest()


def verify(encoded: str, password: str) -> bool:
    try:
        return hasher.verify(encoded, password)
    except VerifyMismatchError:
        return False


def current(
    request: Request, db: DB, token: Annotated[str | None, Security(cookie)]
) -> LoginSession:
    if token:
        row = db.execute(
            select(LoginSession, User.role, User.access_expires_at)
            .join(User, User.id == LoginSession.owner_id)
            .where(
                LoginSession.digest == digest(token),
                User.access_expires_at.is_(None) | (User.access_expires_at > now()),
            )
        ).one_or_none()
        if row:
            active, role, deadline = row._tuple()
            set_owner(db, active.owner_id)
            if min(active.expires_at, active.absolute_expiry) > now():
                if (
                    request.method not in ("GET", "HEAD")
                    and request.url.path not in {"/v1/auth/logout", "/v1/auth/refresh"}
                    and role != "owner"
                    and not (
                        request.url.path == "/v1/auth/password" and deadline is None
                    )
                ):
                    audit(db, active.owner_id, "role.denied")
                    db.commit()
                    raise HTTPException(403, "Read-only account.")
                if request.url.path not in {
                    "/v1/auth/logout",
                    "/v1/auth/refresh",
                    "/v1/auth/password",
                    "/v1/billing",
                    "/v1/billing/checkout",
                    "/v1/billing/cancel",
                } and not membership.allowed(db, active.owner_id):
                    raise HTTPException(
                        402, "Your access period has ended. Review your membership."
                    )
                return active
            db.delete(active)
            audit(db, active.owner_id, "session.expired")
            db.commit()
    raise HTTPException(401, "Sign in to continue.")


Active = Annotated[LoginSession, Depends(current)]


def rotate(response: Response, active: LoginSession, *, remember: bool) -> None:
    token = token_urlsafe(32)
    active.digest = digest(token)
    start = now()
    active.expires_at = (
        active.absolute_expiry
        if remember
        else min(start + WINDOW, active.absolute_expiry)
    )
    response.set_cookie(
        COOKIE,
        token,
        httponly=True,
        secure=SECURE_COOKIE,
        samesite="strict",
        max_age=int((active.expires_at - start).total_seconds()),
        path="/",
    )


def view(db: DB, active: LoginSession) -> Profile:
    user, details = db.execute(
        select(User, UserProfile)
        .join(UserProfile, UserProfile.owner_id == User.id)
        .where(User.id == active.owner_id)
    ).one()
    return Profile(
        id=user.id,
        role=user.role,
        access_expires_at=user.access_expires_at,
        email=user.email,
        display_name=details.display_name,
        timezone=details.timezone,
        expires_at=active.expires_at,
        absolute_expiry=active.absolute_expiry,
    )


def start_session(
    db: DB, response: Response, owner: UUID, event: str, *, remember: bool = False
) -> Profile:
    set_owner(db, owner)
    deadline = db.scalar(select(User.access_expires_at).where(User.id == owner))
    if deadline and deadline <= now():
        audit(db, owner, "login.expired")
        db.commit()
        raise HTTPException(401, "Invalid email or password.")
    ceiling = now() + (REMEMBERED if remember else LIFETIME)
    active = LoginSession(
        owner_id=owner, absolute_expiry=min(ceiling, deadline) if deadline else ceiling
    )
    rotate(response, active, remember=remember)
    db.add(active)
    audit(db, owner, event)
    result = view(db, active)
    db.commit()
    return result


@router.post("/auth/register", status_code=201)
def register(data: Register, db: DB, response: Response) -> Profile:
    if HOSTED:
        raise HTTPException(403, "Registration is closed. Contact the operator.")
    return create_account(data, db, response)


@router.post("/auth/trial", status_code=201)
def trial(data: Register, db: DB, response: Response) -> Profile:
    if HOSTED and os.getenv("NEXUS_TRIALS") != "1":
        raise HTTPException(403, "Trial registration is closed.")
    db.execute(text("SELECT pg_advisory_xact_lock(11833922)"))
    # Bound concurrent registrations across serverless instances as well as by client IP.
    if (
        HOSTED
        and (
            db.scalar(
                select(func.count())
                .select_from(User)
                .where(User.created_at > now() - timedelta(hours=1))
            )
            or 0
        )
        >= 30
    ):
        raise HTTPException(429, "Trial registration is busy. Please try again later.")
    return create_account(data, db, response, is_trial=True)


def create_account(
    data: Register, db: DB, response: Response, *, is_trial: bool = False
) -> Profile:
    owner = db.scalar(
        insert(User)
        .values(
            email=data.email.lower(),
            password_hash=hasher.hash(data.password.get_secret_value()),
        )
        .on_conflict_do_nothing(index_elements=[User.email])
        .returning(User.id)
    )
    if owner is None:
        audit(db, None, "registration.denied")
        db.commit()
        raise HTTPException(409, "Unable to register this email.")
    set_owner(db, owner)
    db.add(UserProfile(owner_id=owner, display_name=data.display_name))
    if is_trial:
        membership.enroll(db, owner, now())
        audit(db, owner, "trial.started")
    return start_session(
        db, response, owner, "account.registered", remember=data.remember
    )


@router.post("/auth/login")
def login(data: Login, db: DB, response: Response) -> Profile:
    user = db.scalar(
        select(User).where(User.email == data.email.lower()).with_for_update()
    )
    if (
        not verify(
            user.password_hash if user else dummy_hash, data.password.get_secret_value()
        )
        or not user
    ):
        if user:
            set_owner(db, user.id)
        audit(db, user.id if user else None, "login.failed")
        db.commit()
        raise HTTPException(401, "Invalid email or password.")
    return start_session(
        db, response, user.id, "login.succeeded", remember=data.remember
    )


@router.post("/auth/logout", status_code=204)
def logout(db: DB, active: Active, response: Response) -> None:
    db.delete(active)
    audit(db, active.owner_id, "session.logout")
    db.commit()
    response.delete_cookie(
        COOKIE, path="/", httponly=True, secure=SECURE_COOKIE, samesite="strict"
    )


@router.post("/auth/refresh")
def refresh(db: DB, active: Active, response: Response) -> Profile:
    # Lock and re-read the digest to reject simultaneous replays.
    locked = db.scalar(
        select(LoginSession)
        .where(LoginSession.digest == active.digest)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if not locked or min(locked.expires_at, locked.absolute_expiry) <= now():
        raise HTTPException(401, "Sign in to continue.")
    # A fixed deadline stays fixed on rotation, including a short session's last window.
    rotate(response, locked, remember=locked.expires_at == locked.absolute_expiry)
    audit(db, locked.owner_id, "session.refreshed")
    result = view(db, locked)
    db.commit()
    return result


# A private contact preference, separate from any verified login identity.
CONTACT = "profile.contact"


@router.get("/profile/contact")
def contact(db: DB, active: Active) -> Contact:
    phone = db.scalar(
        select(Integration.credential).where(
            Integration.owner_id == active.owner_id, Integration.provider == CONTACT
        )
    )
    return Contact(phone=phone or "")


@router.put("/profile/contact")
def update_contact(data: Contact, db: DB, active: Active) -> Contact:
    owner = active.owner_id
    if data.phone:
        db.execute(
            insert(Integration)
            .values(owner_id=owner, provider=CONTACT, credential=data.phone)
            .on_conflict_do_update(
                index_elements=[Integration.owner_id, Integration.provider],
                set_={"credential": data.phone},
            )
        )
    else:
        db.execute(
            delete(Integration).where(
                Integration.owner_id == owner, Integration.provider == CONTACT
            )
        )
    audit(db, owner, "profile.contact.updated")
    db.commit()
    return data


@router.get("/profile")
def profile(db: DB, active: Active) -> Profile:
    return view(db, active)


@router.put("/profile")
def update_profile(data: ProfileUpdate, db: DB, active: Active) -> Profile:
    details = db.scalars(
        select(UserProfile).where(UserProfile.owner_id == active.owner_id)
    ).one()
    details.display_name = data.display_name
    details.timezone = data.timezone
    audit(db, active.owner_id, "profile.updated")
    result = view(db, active)
    db.commit()
    return result


@router.post("/auth/password")
def change_password(
    data: PasswordChange, db: DB, active: Active, response: Response
) -> Profile:
    user = db.scalars(
        select(User).where(User.id == active.owner_id).with_for_update()
    ).one()
    if not verify(user.password_hash, data.current_password.get_secret_value()):
        audit(db, user.id, "password.denied")
        db.commit()
        raise HTTPException(403, "Check the current password.")
    user.password_hash = hasher.hash(data.new_password.get_secret_value())
    db.execute(delete(LoginSession).where(LoginSession.owner_id == user.id))
    return start_session(db, response, user.id, "password.changed")
