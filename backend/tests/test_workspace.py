from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from secrets import token_urlsafe
from uuid import UUID

import pytest
from cryptography.fernet import InvalidToken
from sqlalchemy import inspect, select, text, update
from sqlalchemy.exc import DBAPIError
from sqlalchemy.orm import Session

from app import database
from app.auth import digest, now
from app.config import CIPHER, COOKIE, ORIGIN
from app.database import set_owner
from app.models import Approval, Base, Integration, LoginSession, Task, User
from tests.conftest import browser, register

AUTH = "/v1/auth/"
PROFILE = "/v1/profile"
TASKS = "/v1/tasks"
APPROVALS = "/v1/approvals"


def test_migration_tables_and_rls() -> None:
    with database.engine.connect() as conn:
        assert set(inspect(conn).get_table_names()) == set(Base.metadata.tables) | {
            "alembic_version"
        }
        assert conn.scalar(text("select version_num from alembic_version")) == "0012"
        assert (
            conn.scalar(
                text(
                    "select count(*) from pg_class where relnamespace=current_schema()::regnamespace and relrowsecurity and relforcerowsecurity"
                )
            )
            == 40
        )


def test_login_logout_hash_and_profile() -> None:
    c = browser()
    creds = register(c)
    profile = c.get(PROFILE).json()
    assert profile["email"] == creds["email"]
    assert "password_hash" not in profile
    assert (
        c.put(
            PROFILE, json={"display_name": "Asha", "timezone": "Asia/Kolkata"}
        ).json()["display_name"]
        == "Asha"
    )
    assert (
        c.put(
            PROFILE, json={"display_name": "Asha", "timezone": "unknown-zone"}
        ).status_code
        == 422
    )
    assert (
        c.post(AUTH + "register", json={**creds, "display_name": "Reader"}).status_code
        == 409
    )
    token = c.cookies[COOKIE]
    with Session(database.engine) as db:
        account = db.scalars(select(User).where(User.email == creds["email"])).one()
        assert account.password_hash.startswith("$argon2id$")
        assert db.scalar(
            select(LoginSession.digest).where(LoginSession.owner_id == account.id)
        ) == digest(token)
    assert c.post(AUTH + "logout").status_code == 204
    assert c.get(PROFILE).status_code == 401
    c.cookies.set(COOKIE, token)
    assert c.get(PROFILE).status_code == 401
    c.cookies.clear()
    bad = c.post(AUTH + "login", json={**creds, "password": token_urlsafe(32)})
    assert bad.status_code == 401
    assert (
        bad.json()
        == c.post(AUTH + "login", json={**creds, "email": "absent@example.com"}).json()
    )
    ok = c.post(AUTH + "login", json=creds)
    assert ok.status_code == 200
    assert "httponly" in ok.headers["set-cookie"].lower()
    assert "samesite=strict" in ok.headers["set-cookie"].lower()
    assert ok.json()["display_name"] == "Asha"
    with Session(database.engine) as db:
        set_owner(db, UUID(profile["id"]))
        events = db.scalars(text("select event from audit_logs")).all()
        assert {
            "account.registered",
            "login.failed",
            "login.succeeded",
            "session.logout",
            "profile.updated",
        } <= set(events)


def test_remembered_browser_and_revocation() -> None:
    c = browser()
    login = register(c)
    assert c.post(AUTH + "logout", json={}).status_code == 204
    assert c.post(AUTH + "login", json={**login, "remember": "yes"}).status_code == 422
    result = c.post(AUTH + "login", json={**login, "remember": True})
    end = result.json()["absolute_expiry"]
    assert result.json()["expires_at"] == end
    assert (
        timedelta(days=29) < datetime.fromisoformat(end) - now() <= timedelta(days=30)
    )
    cookie = next(iter(c.cookies.jar))
    assert (
        cookie.expires and 29 * 86400 < cookie.expires - now().timestamp() <= 30 * 86400
    )
    assert c.get(AUTH + "identity").json()["signed_in"] is True
    renewed = c.post(AUTH + "refresh", json={})
    for field in ("expires_at", "absolute_expiry"):
        assert datetime.fromisoformat(renewed.json()[field]) == datetime.fromisoformat(
            end
        )
    old = c.cookies[COOKIE]
    assert c.post(AUTH + "logout", json={}).status_code == 204
    c.cookies.set(COOKIE, old)
    assert "signed_in" not in c.get(AUTH + "identity").json()
    assert c.get(PROFILE).status_code == 401
    short = c.post(AUTH + "login", json={**login, "remember": False}).json()
    assert datetime.fromisoformat(short["expires_at"]) - now() <= timedelta(minutes=30)
    assert datetime.fromisoformat(short["absolute_expiry"]) - now() <= timedelta(
        hours=8
    )


def test_password_change_and_rotation() -> None:
    c, other = browser(), browser()
    creds = register(c)
    assert other.post(AUTH + "login", json=creds).status_code == 200
    old = c.cookies[COOKIE]
    absolute = c.get(PROFILE).json()["absolute_expiry"]
    assert c.post(AUTH + "refresh").json()["absolute_expiry"] == absolute
    assert c.cookies[COOKIE] != old
    replay = browser()
    replay.cookies.set(COOKIE, old)
    assert replay.post(AUTH + "refresh").status_code == 401
    new = token_urlsafe(24)
    assert (
        c.post(
            AUTH + "password",
            json={"current_password": creds["password"], "new_password": new},
        ).status_code
        == 200
    )
    assert other.get(PROFILE).status_code == 401
    assert c.get(PROFILE).status_code == 200
    assert other.post(AUTH + "login", json=creds).status_code == 401
    assert (
        other.post(AUTH + "login", json={**creds, "password": new}).status_code == 200
    )


@pytest.mark.parametrize("field", ["absolute_expiry", "expires_at"])
def test_expiry(field: str) -> None:
    c = browser()
    register(c)
    with database.engine.begin() as conn:
        conn.execute(
            update(LoginSession)
            .where(LoginSession.digest == digest(c.cookies[COOKIE]))
            .values({field: now() - timedelta(seconds=1)})
        )
    assert c.post(AUTH + "refresh").status_code == 401
    assert c.get(TASKS).status_code == 401


def test_protected_and_validation() -> None:
    c = browser()
    for path in (PROFILE, TASKS, APPROVALS, "/v1/agents"):
        assert c.get(path).status_code == 401
    assert (
        c.post(
            "/v1/research/search", headers={"X-Filename": "a.pdf", "X-Query": "test"}
        ).status_code
        == 401
    )
    short = token_urlsafe(4)
    invalid = c.post(
        AUTH + "register",
        json={"email": "a@example.com", "display_name": "A", "password": short},
    )
    assert invalid.status_code == 422 and short not in invalid.text
    assert (
        c.post(
            AUTH + "login", headers={"Origin": "https://example.org"}, json={}
        ).status_code
        == 403
    )
    assert (
        c.post(AUTH + "login", headers={"X-Nexus-Request": ""}, json={}).status_code
        == 403
    )
    preflight = c.options(
        TASKS,
        headers={
            "Origin": ORIGIN,
            "Access-Control-Request-Method": "PATCH",
            "Access-Control-Request-Headers": "X-Nexus-Request",
        },
    )
    assert preflight.headers["access-control-allow-origin"] == ORIGIN
    assert preflight.headers["access-control-allow-credentials"] == "true"
    assert "security" in c.get("/openapi.json").json()["paths"][TASKS]["get"]


def test_auth_throttle() -> None:
    c = browser()
    for _ in range(20):
        assert c.post(AUTH + "login", json={}).status_code == 422
    assert c.post(AUTH + "login", json={}).status_code == 429


def test_crud_and_isolation() -> None:
    a, b = browser(), browser()
    register(a)
    register(b)
    assert a.get(TASKS).json() == []
    assert a.post(TASKS, json={"title": " "}).status_code == 422
    assert a.post(TASKS, json={"title": "bad\x00title"}).status_code == 422
    assert (
        a.post(
            TASKS, json={"title": "study", "owner_id": b.get(PROFILE).json()["id"]}
        ).status_code
        == 422
    )
    created = a.post(TASKS, json={"title": "study"})
    assert created.status_code == 201
    path = TASKS + "/" + created.json()["id"]
    assert a.get(path).json()["title"] == "study"
    assert b.get(TASKS).json() == []
    assert (
        b.get(path).status_code
        == b.patch(path, json={"title": "x"}).status_code
        == b.delete(path).status_code
        == 404
    )
    assert a.patch(path, json={}).status_code == 422
    assert a.patch(path, json={"completed": True, "title": "revision"}).json()[
        "completed"
    ]
    assert a.get(path).json()["title"] == "revision"
    with Session(database.engine) as db:
        set_owner(db, UUID(b.get(PROFILE).json()["id"]))
        assert db.scalars(select(Task)).all() == []
        db.add(Task(owner_id=UUID(a.get(PROFILE).json()["id"]), title="blocked"))
        with pytest.raises(DBAPIError):
            db.flush()
    assert a.delete(path).status_code == 204
    assert a.get(path).status_code == 404
    assert [r["key"] for r in a.get("/v1/agents").json() if r["enabled"]] == [
        "career",
        "developer",
        "gate",
        "productivity",
        "rbi",
        "research",
    ]
    assert a.get("/v1/agents/research").status_code == 200


@pytest.mark.parametrize("case", ["approve", "reject", "expired", "stale"])
def test_approvals(case: str) -> None:
    a, b = browser(), browser()
    register(a)
    register(b)
    path = TASKS + "/" + a.post(TASKS, json={"title": "study"}).json()["id"]
    a.patch(path, json={"completed": True})
    created = a.post(APPROVALS, json={"action": "tasks.clear_completed"})
    assert created.status_code == 201
    approval = APPROVALS + "/" + created.json()["id"]
    assert b.get(approval).status_code == 404
    assert b.get(APPROVALS).json() == []
    assert (
        b.post(approval + "/decision", json={"decision": "approve"}).status_code == 404
    )
    if case == "stale":
        a.patch(path, json={"title": "new"})
    if case == "expired":
        with Session(database.engine) as db:
            set_owner(db, UUID(a.get(PROFILE).json()["id"]))
            db.execute(update(Approval).values(expires_at=now() - timedelta(seconds=2)))
            db.commit()
    decision = {"decision": "reject" if case == "reject" else "approve"}
    result = a.post(approval + "/decision", json=decision)
    assert result.status_code == (409 if case in ("stale", "expired") else 200)
    assert a.get(approval).json()["status"] == {
        "approve": "approved",
        "reject": "rejected",
    }.get(case, case)
    assert a.post(approval + "/decision", json=decision).status_code == 409
    assert a.get(path).status_code == (404 if case == "approve" else 200)


def test_credentials_are_encrypted() -> None:
    c = browser()
    register(c)
    secret = token_urlsafe(32)
    with Session(database.engine) as db:
        owner = UUID(c.get(PROFILE).json()["id"])
        set_owner(db, owner)
        db.add(Integration(owner_id=owner, provider="unit-test", credential=secret))
        db.flush()
        blob = db.scalar(text("select credential from integrations"))
        assert secret.encode() not in blob
        assert db.scalars(select(Integration)).one().credential == secret
        with pytest.raises(InvalidToken):
            CIPHER.decrypt(blob[:-5])


def test_concurrent_decisions_execute_once() -> None:
    a, b = browser(), browser()
    creds = register(a)
    assert b.post(AUTH + "login", json=creds).status_code == 200
    task = a.post(TASKS, json={"title": "review"}).json()
    a.patch(TASKS + "/" + task["id"], json={"completed": True})
    review = a.post(APPROVALS, json={"action": "tasks.clear_completed"}).json()
    path = APPROVALS + "/" + review["id"] + "/decision"
    with ThreadPoolExecutor(max_workers=2) as pool:
        pending = [
            pool.submit(c.post, path, json={"decision": "approve"}) for c in (a, b)
        ]
        assert sorted(f.result().status_code for f in pending) == [200, 409]
    assert a.get(TASKS).json() == []
