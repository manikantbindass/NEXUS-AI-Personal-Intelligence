"""Only explicit decisions can reach the two fixed write endpoints."""

import json
from base64 import urlsafe_b64encode
from datetime import UTC, datetime, timedelta
from email.message import EmailMessage
from email.policy import SMTP
from typing import Literal, Self
from uuid import UUID
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from pydantic import EmailStr, Field, model_validator
from sqlalchemy import select

from app.auth import Active, digest, now
from app.database import DB, audit, set_owner
from app.models import GoogleReview, LoginSession
from app.schemas import Input, ProfileUpdate, Title

from . import client as google
from .calendar import retrieve
from .client import Json
from .oauth import router


class Send(Input):
    action: Literal["send"]
    recipient: EmailStr
    subject: Title
    body: str = Field(min_length=1, max_length=3500)

    @model_validator(mode="after")
    def safe(self) -> Self:
        if (
            any(c in self.subject + self.recipient for c in "\r\n")
            or not self.body.strip()
            or not self.recipient.isascii()
        ):
            raise ValueError("Invalid message.")
        return self

    def raw(self, sender: str) -> str:
        msg = EmailMessage(policy=SMTP)
        msg["From"] = sender
        msg["To"] = self.recipient
        msg["Subject"] = self.subject
        msg.set_content(self.body)
        return urlsafe_b64encode(msg.as_bytes()).decode()


class Create(Input):
    action: Literal["create"]
    title: Title
    start: datetime
    end: datetime
    timezone: str = Field(max_length=64)
    location: str = Field(max_length=300)
    description: str = Field(max_length=2000)

    @model_validator(mode="after")
    def local(self) -> Self:
        ProfileUpdate.valid_zone(self.timezone)
        zone = ZoneInfo(self.timezone)
        for name, t in (("start", self.start), ("end", self.end)):
            value = t.replace(tzinfo=zone) if not t.tzinfo else t
            wall = value.astimezone(UTC).astimezone(zone)
            if (
                wall.replace(tzinfo=None) != t.replace(tzinfo=None)
                or wall.utcoffset() != value.utcoffset()
                or wall.replace(fold=1).utcoffset() != wall.replace(fold=0).utcoffset()
            ):
                raise ValueError("Ambiguous or invalid local time.")
            setattr(self, name, wall)
        if not now() < self.start < self.end:
            raise ValueError("Choose future times in order.")
        return self

    def event(self, key: UUID) -> Json:
        return {
            "id": key.hex,
            "summary": self.title,
            "location": self.location,
            "description": self.description,
            "start": {"dateTime": self.start.isoformat(), "timeZone": self.timezone},
            "end": {"dateTime": self.end.isoformat(), "timeZone": self.timezone},
        }


class Decision(Input):
    decision: Literal["approve", "reject"]
    fingerprint: str = Field(pattern=r"^[a-f0-9]{64}$")


def preview(review: GoogleReview) -> Json:
    return dict(
        id=str(review.id),
        status="expired"
        if review.status == "pending" and review.expires_at <= now()
        else review.status,
        expires=review.expires_at.isoformat(),
        fingerprint=digest(review.payload),
        **json.loads(review.payload),
    )


@router.post("/reviews", status_code=201)
def prepare(data: Send | Create, db: DB, active: Active) -> Json:
    owner = active.owner_id
    _, link = google.require(db, owner)
    payload = json.dumps(
        {
            "account": json.loads(link.credential)["email"],
            "details": data.model_dump(mode="json"),
        },
        sort_keys=True,
    )
    previous = db.scalars(
        select(GoogleReview)
        .where(
            GoogleReview.owner_id == owner,
            GoogleReview.status.in_(["pending", "claimed", "unknown", "completed"]),
            GoogleReview.expires_at > now(),
        )
        .order_by(GoogleReview.created_at.desc())
    )
    if any(r.payload == payload for r in previous):
        raise HTTPException(409, "Identical action already in recent reviews.")
    row = GoogleReview(
        owner_id=owner,
        action=data.action,
        payload=payload,
        expires_at=now() + timedelta(minutes=10),
    )
    db.add(row)
    db.flush()
    audit(db, owner, "google." + data.action + ".prepared", row.id)
    db.commit()
    return preview(row)


@router.post("/reviews/{key}")
def decide(key: UUID, data: Decision, db: DB, active: Active) -> Json:
    owner = active.owner_id
    state, link = google.require(db, owner)
    row = db.scalar(
        select(GoogleReview)
        .where(GoogleReview.owner_id == owner, GoogleReview.id == key)
        .with_for_update()
    )
    if not row or row.status != "pending" or digest(row.payload) != data.fingerprint:
        raise HTTPException(409, "Review unavailable or changed.")
    if row.expires_at <= now():
        row.status = "expired"
        audit(db, owner, "google.review.expired", key)
        db.commit()
        raise HTTPException(409, "Review expired.")
    if data.decision == "reject":
        row.status = "rejected"
        audit(db, owner, "google.review.rejected", key)
        db.commit()
        return preview(row)
    payload = json.loads(row.payload)
    if (
        payload["account"] != json.loads(link.credential)["email"]
        or payload["details"]["action"] != row.action
    ):
        raise HTTPException(409, "Account or action changed.")
    token = google.access(link, row.action)
    try:
        if row.action == "send":
            url = google.GMAIL + "/messages/send"
            body = {
                "raw": Send.model_validate(payload["details"]).raw(payload["account"])
            }
        else:
            event = Create.model_validate(payload["details"])
            if any(
                e["busy"]
                for e in retrieve(token, event.start, event.end, event.timezone)
            ):
                raise HTTPException(
                    409, "The primary calendar is busy. Prepare another slot."
                )
            url = google.EVENTS
            body = event.event(key)
    except ValueError:
        raise HTTPException(409, "Invalid or outdated review.") from None
    if row.expires_at <= now() or not db.scalar(
        select(LoginSession.id).where(
            LoginSession.id == active.id,
            LoginSession.owner_id == owner,
            LoginSession.expires_at > now(),
            LoginSession.absolute_expiry > now(),
        )
    ):
        raise HTTPException(409, "Session or review expired.")
    row.status = "claimed"
    audit(db, owner, "google." + row.action + ".approved", key)
    db.commit()
    # Durable single-use claim before I/O, including process crashes.
    set_owner(db, owner)
    state, link = google.require(db, owner)
    row = db.scalar(
        select(GoogleReview)
        .where(
            GoogleReview.owner_id == owner,
            GoogleReview.id == key,
            GoogleReview.status == "claimed",
        )
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if (
        not row
        or row.expires_at <= now()
        or digest(row.payload) != data.fingerprint
        or json.loads(link.credential)["email"] != payload["account"]
        or google.WRITE[row.action] not in json.loads(link.credential)["scopes"]
        or not db.scalar(
            select(LoginSession.id).where(
                LoginSession.id == active.id,
                LoginSession.owner_id == owner,
                LoginSession.expires_at > now(),
                LoginSession.absolute_expiry > now(),
            )
        )
    ):
        raise HTTPException(409, "Review is no longer executable.")
    try:
        result = google.request(url, token=google.access(link, row.action), body=body)
        row.status = "completed" if result.get("id") else "unknown"
    except HTTPException as exc:
        row.status = "failed" if exc.status_code in (403, 404, 429) else "unknown"
    if row.action == "create" and row.status in ("unknown", "completed"):
        state.events = None
        state.briefing = None
    audit(db, owner, f"google.{row.action}.{row.status}", key)
    db.commit()
    return preview(row)
