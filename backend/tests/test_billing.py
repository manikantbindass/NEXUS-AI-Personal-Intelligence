import hashlib
import hmac
import json
from datetime import UTC, datetime, timedelta
from secrets import token_hex
from typing import Any
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app import auth, billing, database, membership
from tests.conftest import browser, register


def trial(c: TestClient) -> tuple[UUID, dict[str, str]]:
    body = {
        "email": uuid4().hex + "@example.com",
        "display_name": "Trial",
        "password": token_hex(22),
    }
    response = c.post("/v1/auth/trial", json=body)
    assert response.status_code == 201
    return UUID(response.json()["id"]), body


def expire(owner: UUID) -> None:
    with Session(database.engine) as db, db.begin():
        database.set_owner(db, owner)
        row, state = billing.locked(db, owner)
        state.trial_end = auth.now() - timedelta(seconds=1)
        row.credential = state.model_dump_json()


def test_trials_do_not_charge_or_change_existing_accounts(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    c, old = browser(), browser()
    register(old)
    monkeypatch.setenv("NEXUS_CHECKOUT", "off")
    before = auth.now()
    owner, body = trial(c)
    assert c.get("/v1/tasks").status_code == 200
    info = c.get("/v1/billing").json()
    assert (
        before + timedelta(days=7)
        <= datetime.fromisoformat(info["trial_end"])
        <= auth.now() + timedelta(days=7)
    )
    assert info["checkout"] is False
    assert not old.get("/v1/billing").json()["member"]
    assert c.post("/v1/auth/trial", json=body).status_code == 409
    assert c.post("/v1/billing/checkout", json={"plan": "monthly"}).status_code == 503
    assert c.post("/hooks/razorpay", json={}).status_code == 404
    expire(owner)
    assert c.get("/v1/profile").status_code == 402
    assert c.get("/v1/tasks").status_code == 402
    assert c.post("/v1/tasks", json={"title": "expired"}).status_code == 402
    assert c.get("/v1/billing").json()["active"] is False
    assert old.get("/v1/tasks").status_code == 200
    with Session(database.engine) as db:
        assert owner not in membership.eligible_owners(db)
    assert c.post("/v1/auth/logout", json={}).status_code == 204
    body.pop("display_name")
    assert c.post("/v1/auth/login", json=body).status_code == 200
    assert c.get("/v1/tasks").status_code == 402


def test_remembered_trial_cannot_extend_access() -> None:
    c = browser()
    response = c.post(
        "/v1/auth/trial",
        json={
            "display_name": "Trial",
            "email": uuid4().hex + "@example.com",
            "password": token_hex(22),
            "remember": True,
        },
    )
    assert response.status_code == 201
    expire(UUID(response.json()["id"]))
    assert c.get("/v1/auth/identity").json()["membership_required"] is True
    assert c.get("/v1/dashboard").status_code == 402
    assert c.post("/v1/auth/refresh", json={}).status_code == 200
    assert c.get("/v1/dashboard").status_code == 402
    assert c.post("/v1/auth/logout", json={}).status_code == 204


def test_registration_switch(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(auth, "HOSTED", True)
    monkeypatch.delenv("NEXUS_TRIALS", raising=False)
    c = browser()
    assert (
        c.post(
            "/v1/auth/trial",
            json={
                "display_name": "User",
                "email": "invalid@example.com",
                "password": token_hex(20),
            },
        ).status_code
        == 403
    )
    assert c.get("/v1/billing").status_code == 401
    monkeypatch.setenv("NEXUS_TRIALS", "1")
    monkeypatch.setattr(auth, "HOSTED", False)
    owner, _ = trial(c)
    with Session(database.engine) as db:
        database.set_owner(db, uuid4())
        assert not membership.read(db, owner)


@pytest.mark.parametrize(
    "plan,first,regular,months",
    [
        ("monthly", 9900, 19900, 1),
        ("quarterly", 29900, 42900, 3),
        ("annual", 99900, 99900, 12),
    ],
)
def test_checkout_and_signed_callbacks(
    monkeypatch: pytest.MonkeyPatch, plan: str, first: int, regular: int, months: int
) -> None:
    secret = token_hex(30)
    monkeypatch.setenv("NEXUS_CHECKOUT", "test")
    monkeypatch.setenv("RAZORPAY_KEY_ID", "rzp_test_" + token_hex(6))
    monkeypatch.setenv("RAZORPAY_KEY_SECRET", token_hex(20))
    monkeypatch.setenv("RAZORPAY_WEBHOOK_SECRET", secret)
    for p in billing.PRICES:
        monkeypatch.setenv("RAZORPAY_PLAN_" + p.upper(), "plan_" + p)
    c, other = browser(), browser()
    owner, _ = trial(c)
    trial(other)
    details: dict[str, Any] = {
        "id": "sub_example123",
        "plan_id": "plan_" + plan,
        "short_url": "https://rzp.io/example",
        "status": "created",
    }

    def fake(
        method: str, path: str, payload: dict[str, Any] | None = None
    ) -> dict[str, Any]:
        if path.startswith("plans/"):
            return {
                "id": "plan_" + plan,
                "period": "monthly",
                "interval": months,
                "item": {"currency": "INR", "amount": regular},
            }
        if path.endswith("/cancel"):
            return {"id": details["id"], "status": "cancelled"}
        if method == "POST":
            assert payload and payload["notes"]["nexus_owner"] == str(owner)
            details.update(payload)
        return details

    monkeypatch.setattr(billing, "gateway", fake)
    path = "/v1/billing/checkout"
    assert c.post(path, json={"plan": plan}).status_code == 409
    expire(owner)
    assert c.post(path, json={"plan": plan, "amount": 1}).status_code == 422
    assert c.post(path, json={"plan": plan}).json() == {"url": details["short_url"]}
    assert c.post(path, json={"plan": plan}).json() == {"url": details["short_url"]}
    if months != 12:
        assert details["addons"][0]["item"]["amount"] == first
    else:
        assert "addons" not in details
    assert c.get("/v1/profile").status_code == 402
    details["current_end"] = billing.next_cycle(auth.now(), months)
    payment: dict[str, Any] = {
        "id": "pay_first",
        "amount": first,
        "currency": "INR",
        "status": "captured",
    }
    event = {
        "event": "subscription.charged"
        if months == 12
        else "subscription.authenticated",
        "payload": {
            "payment": {"entity": payment},
            "subscription": {"entity": details},
        },
    }

    def send() -> int:
        body = json.dumps(event).encode()
        signature = hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
        return int(
            c.post(
                "/hooks/razorpay",
                content=body,
                headers={"x-razorpay-signature": signature},
            ).status_code
        )

    assert c.post("/hooks/razorpay", json=event).status_code == 403
    payment["amount"] = 1
    assert send() == 400
    payment["amount"] = first
    assert send() == 204
    assert send() == 204
    assert c.get("/v1/profile").status_code == 200
    assert other.get("/v1/billing").json()["paid_until"] is None
    assert c.get("/v1/billing").json()["payments"] == 1
    assert other.get("/v1/billing").json()["payments"] == 0
    if months != 12:
        payment.update(id="pay_renewal", amount=regular)
        event["event"] = "subscription.charged"
        details["current_end"] += months * 86400 * 28
        # A fresh provider event is independent of the browser session.
        with monkeypatch.context() as scoped:
            scoped.setattr(
                auth, "now", lambda: datetime.fromtimestamp(details["start_at"], tz=UTC)
            )
            assert send() == 204
        assert c.get("/v1/billing").json()["payments"] == 2
    assert other.post("/v1/billing/cancel", json={}).status_code == 409
    assert c.post("/v1/billing/cancel", json={}).status_code == 204
    assert c.get("/v1/billing").json()["renewing"] is False
    assert c.get("/v1/profile").status_code == 200
