"""Hosted Razorpay subscriptions. Only signed, captured INR payments extend access."""

import calendar
import hashlib
import hmac
import os
import re
from datetime import UTC, datetime, timedelta
from typing import Any
from urllib.parse import urlsplit
from uuid import UUID

import httpx
from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel
from sqlalchemy import func, select

from app import auth
from app.database import DB, audit, set_owner
from app.membership import Membership, Plan, read
from app.models import AuditLog, Integration
from app.schemas import Input

router = APIRouter(tags=["Membership"])
# Calendar months, first invoice in paise, regular invoice in paise.
PRICES: dict[Plan, tuple[int, int, int]] = {
    "monthly": (1, 9900, 19900),
    "quarterly": (3, 29900, 42900),
    "annual": (12, 99900, 99900),
}
ROOT = "/v1/billing"


class Selection(Input):
    plan: Plan


class Status(BaseModel):
    payments: int = 0
    member: bool
    checkout: bool
    trial_end: datetime | None = None
    paid_until: datetime | None = None
    active: bool = False
    plan: Plan | None = None
    pending: bool = False
    renewing: bool = False


def plan_id(plan: Plan) -> str:
    return os.getenv("RAZORPAY_PLAN_" + plan.upper(), "")


def configured() -> bool:
    mode = os.getenv("NEXUS_CHECKOUT", "off")
    ids = [plan_id(p) for p in PRICES]
    return (
        mode in {"test", "live"}
        and os.getenv("RAZORPAY_KEY_ID", "").startswith(f"rzp_{mode}_")
        and bool(os.getenv("RAZORPAY_KEY_SECRET"))
        and len(os.getenv("RAZORPAY_WEBHOOK_SECRET", "")) >= 24
        and len(set(ids)) == 3
        and all(re.fullmatch(r"plan_[A-Za-z0-9]+", x) for x in ids)
    )


def gateway(
    method: str, path: str, payload: dict[str, Any] | None = None
) -> dict[str, Any]:
    if not configured():
        raise HTTPException(503, "Checkout is disabled.")
    try:
        with httpx.Client(
            base_url="https://api.razorpay.com/v1/",
            timeout=8,
            trust_env=False,
            auth=(os.environ["RAZORPAY_KEY_ID"], os.environ["RAZORPAY_KEY_SECRET"]),
        ) as c:
            r = c.request(method, path, json=payload)
            r.raise_for_status()
            data = r.json()
            if isinstance(data, dict):
                return data
    except (httpx.HTTPError, ValueError):
        pass
    raise HTTPException(
        502,
        "Razorpay could not confirm the request. Check your membership before retrying.",
    )


def next_cycle(start: datetime, months: int) -> int:
    year, m = divmod(start.year * 12 + start.month - 1 + months, 12)
    return int(
        start.replace(
            year=year,
            month=m + 1,
            day=min(start.day, calendar.monthrange(year, m + 1)[1]),
        ).timestamp()
    )


@router.get(ROOT)
def status(db: DB, active: auth.Active) -> Status:
    entry = read(db, active.owner_id)
    if not entry:
        return Status(member=False, checkout=False)
    state = entry[1]
    return Status(
        payments=db.scalar(
            select(func.count(AuditLog.id)).where(
                AuditLog.owner_id == active.owner_id,
                AuditLog.event.in_(
                    (
                        "billing.subscription.authenticated",
                        "billing.subscription.charged",
                    )
                ),
            )
        )
        or 0,
        member=True,
        checkout=configured(),
        trial_end=state.trial_end,
        paid_until=state.paid_until,
        active=state.end() > auth.now(),
        plan=state.plan,
        pending=bool(state.link and not state.stopped),
        renewing=bool(state.subscription and not state.stopped and not state.link),
    )


def locked(db: DB, owner: UUID) -> tuple[Integration, Membership]:
    record = read(db, owner, lock=True)
    if not record:
        raise HTTPException(403, "This account does not require a subscription.")
    return record


@router.post(ROOT + "/checkout")
def checkout(choice: Selection, db: DB, active: auth.Active) -> dict[str, str]:
    if not configured():
        raise HTTPException(503, "Checkout is disabled.")
    owner = active.owner_id
    row, state = locked(db, owner)
    start = auth.now()
    if state.end() > start:
        raise HTTPException(
            409, "Your current access has not ended. No payment is due."
        )
    if state.subscription and not state.stopped:
        current = gateway("GET", "subscriptions/" + state.subscription)
        if current.get("status") not in {"expired", "cancelled", "completed"}:
            if (
                state.plan == choice.plan
                and state.link
                and current.get("status") == "created"
            ):
                return {"url": state.link}
            raise HTTPException(
                409,
                "A subscription is already in progress. Wait for confirmation or cancel it.",
            )
    months, first, regular = PRICES[choice.plan]
    pid = plan_id(choice.plan)
    plan = gateway("GET", "plans/" + pid)
    item = plan.get("item") or {}
    period = (plan.get("period"), plan.get("interval"))
    if (
        plan.get("id") != pid
        or item.get("amount") != regular
        or item.get("currency") != "INR"
        or (
            period != ("monthly", months)
            and not (months == 12 and period == ("yearly", 1))
            and not (months == 3 and period == ("quarterly", 1))
        )
    ):
        raise HTTPException(503, "Razorpay plan does not match the published price.")
    # No mandate during trial. First discounted period is collected as the upfront
    # payment on a future-start subscription. Subsequent subscriptions pay full price.
    payload: dict[str, Any] = {
        "plan_id": pid,
        "quantity": 1,
        "total_count": 120 // months,
        "expire_by": int(start.timestamp()) + 1800,
        "customer_notify": 1,
        "notes": {"nexus_owner": str(owner)},
    }
    until = None
    if first != regular and state.paid_until is None:
        until = next_cycle(start, months)
        payload.update(
            start_at=until,
            addons=[
                {
                    "item": {
                        "name": "NEXUS AI introductory period",
                        "amount": first,
                        "currency": "INR",
                    }
                }
            ],
        )
    sub = gateway("POST", "subscriptions", payload)
    sid = sub.get("id", "")
    link = sub.get("short_url") or ""
    target = urlsplit(link)
    if (
        not re.fullmatch(r"sub_[A-Za-z0-9]+", sid)
        or sub.get("plan_id") != pid
        or target.scheme != "https"
        or target.netloc not in {"rzp.io", "razorpay.com"}
        or not target.path.startswith("/")
        or (until and sub.get("start_at") != until)
    ):
        raise HTTPException(502, "Unexpected Razorpay subscription.")
    state.subscription = sid
    state.plan = choice.plan
    state.link = link
    state.upfront_until = until
    state.stopped = False
    row.credential = state.model_dump_json()
    audit(db, owner, "billing.checkout", row.id)
    db.commit()
    return {"url": link}


@router.post(ROOT + "/cancel", status_code=204)
def cancel(db: DB, active: auth.Active) -> None:
    row, state = locked(db, active.owner_id)
    if not state.subscription or state.stopped:
        raise HTTPException(409, "No subscription to cancel.")
    info = gateway(
        "POST",
        f"subscriptions/{state.subscription}/cancel",
        {"cancel_at_cycle_end": False},
    )
    if info.get("id") != state.subscription or info.get("status") != "cancelled":
        raise HTTPException(502, "Cancellation not confirmed. Check your subscription.")
    state.stopped = True
    state.link = None
    row.credential = state.model_dump_json()
    audit(db, active.owner_id, "billing.cancelled", row.id)
    db.commit()


class Payload(BaseModel):
    event: str
    payload: dict[str, dict[str, dict[str, Any]]]


@router.post("/hooks/razorpay", status_code=204)
async def webhook(request: Request, db: DB) -> Response:
    if not configured():
        raise HTTPException(404, "Not found.")
    raw = bytearray()
    async for block in request.stream():
        if len(raw) + len(block) > 131072:
            raise HTTPException(413, "Webhook too large.")
        raw.extend(block)
    expected = hmac.new(
        os.environ["RAZORPAY_WEBHOOK_SECRET"].encode(), raw, hashlib.sha256
    ).hexdigest()
    if not hmac.compare_digest(
        expected.encode(), request.headers.get("x-razorpay-signature", "").encode()
    ):
        raise HTTPException(403, "Invalid webhook signature.")
    try:
        event = Payload.model_validate_json(bytes(raw))
        sub = event.payload["subscription"]["entity"]
        owner = UUID(sub["notes"]["nexus_owner"])
        set_owner(db, owner)
        row, state = locked(db, owner)
        if (
            not state.plan
            or not state.subscription
            or sub["id"] != state.subscription
            or sub["plan_id"] != plan_id(state.plan)
        ):
            return Response(status_code=204)
        if event.event in {
            "subscription.cancelled",
            "subscription.completed",
            "subscription.expired",
        }:
            if state.stopped:
                return Response(status_code=204)
            state.stopped = True
            state.link = None
        elif event.event in {"subscription.authenticated", "subscription.charged"}:
            upfront = event.event == "subscription.authenticated"
            if upfront and not state.upfront_until:
                return Response(status_code=204)
            payment = event.payload["payment"]["entity"]
            payment_id = payment["id"]
            if not re.fullmatch(r"pay_[A-Za-z0-9]+", payment_id):
                raise ValueError
            if state.last_payment == payment_id:
                return Response(status_code=204)
            months, first, regular = PRICES[state.plan]
            if (
                payment["currency"] != "INR"
                or payment["status"] != "captured"
                or payment["amount"] != (first if upfront else regular)
                or payment.get("amount_refunded", 0) != 0
            ):
                raise ValueError
            end = sub["start_at"] if upfront else sub["current_end"]
            if not isinstance(end, int) or (upfront and end != state.upfront_until):
                raise ValueError
            deadline = datetime.fromtimestamp(end, UTC)
            if deadline > auth.now() + timedelta(days=months * 31 + 2):
                raise ValueError
            if state.paid_until and deadline <= state.paid_until:
                return Response(status_code=204)
            state.paid_until = deadline
            state.last_payment = payment_id
            state.link = None
        else:
            return Response(status_code=204)
        row.credential = state.model_dump_json()
        audit(db, owner, "billing." + event.event, row.id)
        db.commit()
    except (ValueError, KeyError, TypeError, AttributeError, OverflowError, OSError):
        raise HTTPException(400, "Invalid subscription event.") from None
    return Response(status_code=204)
