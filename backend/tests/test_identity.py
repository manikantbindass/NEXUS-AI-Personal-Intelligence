from collections.abc import Iterator
from secrets import token_hex
from urllib.parse import parse_qs, urlsplit
from uuid import uuid4

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import insert, text
from sqlalchemy.orm import Session

from app import auth, database, guards, identity
from app.main import app
from app.models import User
from tests.conftest import browser, register


def test_method_discovery_preserves_login_budget() -> None:
    client = browser()
    for _ in range(21):
        assert client.get("/v1/auth/identity").status_code == 200
    for _ in range(20):
        assert client.post("/v1/auth/login", json={}).status_code == 422
    assert client.post("/v1/auth/login", json={}).status_code == 429


def test_private_enrollment(monkeypatch: pytest.MonkeyPatch) -> None:
    invitation = token_hex(32)
    monkeypatch.setenv("NEXUS_ENROLLMENT_HASH", auth.digest(invitation))
    monkeypatch.setattr(guards, "SERVERLESS", True)
    gateway = token_hex(32)
    monkeypatch.setattr(guards, "GATEWAY_KEY", gateway)
    client = browser()
    assert client.get("/v1/profile").status_code == 404
    client.headers["X-Nexus-Gateway"] = gateway
    assert client.post("/v1/auth/register").status_code == 403
    data = dict(
        email="reader@example.com",
        password=token_hex(16),
        display_name="Reader",
        invitation=invitation,
    )
    # Fresh workspace inside a rolled-back transaction, independent of test order.
    with database.engine.connect() as conn, conn.begin() as transaction:
        schema = "enroll_" + uuid4().hex
        conn.execute(text(f"CREATE SCHEMA {schema}"))
        conn.execute(text(f"SET LOCAL search_path TO {schema}"))
        config = Config("alembic.ini")
        config.attributes["connection"] = conn
        command.upgrade(config, "head")

        def isolated_db() -> Iterator[Session]:
            with Session(conn, join_transaction_mode="create_savepoint") as db:
                yield db

        app.dependency_overrides[database.session] = isolated_db
        try:
            monkeypatch.setenv("NEXUS_TRIALS", "1")
            visitor = browser()
            visitor.headers["X-Nexus-Gateway"] = gateway
            assert (
                visitor.post(
                    "/v1/auth/trial",
                    json={
                        "email": "visitor@example.com",
                        "password": token_hex(16),
                        "display_name": "Visitor",
                    },
                ).status_code
                == 201
            )
            assert visitor.get("/v1/billing").json()["active"]
            conn.execute(
                insert(User).values(
                    email="demo@example.com",
                    role="viewer",
                    password_hash=auth.dummy_hash,
                )
            )
            url = "/v1/auth/activate"
            assert (
                client.post(url, json={**data, "invitation": token_hex(32)}).status_code
                == 403
            )
            assert client.post(url, json=data).status_code == 201
            assert client.get("/v1/profile").status_code == 200
            assert (
                client.post(
                    url, json={**data, "email": "other@example.com"}
                ).status_code
                == 403
            )
        finally:
            app.dependency_overrides.pop(database.session)
            transaction.rollback()


def test_temporary_viewer() -> None:
    owner = browser()
    register(owner)
    assert owner.post("/v1/tasks", json={"title": "Private"}).status_code == 201
    client = browser()
    login = register(client)
    with database.engine.begin() as conn:
        conn.execute(
            text(
                "UPDATE users SET role='viewer', access_expires_at=now()+interval '1 hour' WHERE email=:email"
            ),
            {"email": login["email"]},
        )
    client.cookies.clear()
    result = client.post("/v1/auth/login", json=login)
    assert result.status_code == 200
    assert result.json()["role"] == "viewer"
    assert result.json()["access_expires_at"] == result.json()["absolute_expiry"]
    assert client.get("/v1/tasks").json() == []
    assert client.post("/v1/tasks", json={"title": "Denied"}).status_code == 403
    assert (
        client.post(
            "/v1/auth/password",
            json={"current_password": login["password"], "new_password": token_hex(18)},
        ).status_code
        == 403
    )
    assert (
        client.post("/v1/auth/refresh").json()["absolute_expiry"]
        == result.json()["access_expires_at"]
    )
    with database.engine.begin() as conn:
        conn.execute(
            text(
                "UPDATE users SET access_expires_at=now()-interval '1 minute' WHERE email=:email"
            ),
            {"email": login["email"]},
        )
    assert client.get("/v1/profile").status_code == 401
    assert client.post("/v1/auth/login", json=login).status_code == 401
    assert owner.get("/v1/profile").status_code == 200


def test_identity_login(monkeypatch: pytest.MonkeyPatch) -> None:
    client = browser()
    root = "/v1/auth/identity"
    monkeypatch.delenv("AUTH0_DOMAIN", raising=False)
    assert client.get(root).json() == {"enabled": []}
    assert client.post(root + "/start", json={"provider": "github"}).status_code == 503
    details = register(client)
    monkeypatch.setenv("AUTH0_DOMAIN", "test.us.auth0.com")
    monkeypatch.setenv("AUTH0_CLIENT_ID", token_hex(8))
    monkeypatch.setenv("AUTH0_CLIENT_SECRET", token_hex(32))
    monkeypatch.setenv("AUTH0_CONNECTIONS", "google,github,linkedin,facebook,sms")
    assert set(client.get(root).json()["enabled"]) == set(identity.CONNECTIONS)
    subject = token_hex(32)
    monkeypatch.setattr(identity, "exchange", lambda provider, code, verifier: subject)
    choice = {"provider": "github"}
    link = {**choice, "password": details["password"]}
    assert (
        client.post(
            root + "/link", json={**choice, "password": token_hex(12)}
        ).status_code
        == 403
    )

    def complete(c: TestClient, linking: bool = False, valid: bool = True) -> str:
        begin = c.post(
            root + ("/link" if linking else "/start"),
            json=link if linking else {**choice, "remember": True},
        )
        query = parse_qs(urlsplit(begin.json()["url"]).query)
        assert query["code_challenge_method"] == ["S256"]
        assert query["connection"] == ["github"]
        params = dict(
            code=token_hex(16), state=query["state"][0] if valid else token_hex(12)
        )
        response = c.get(identity.CALLBACK, params=params, follow_redirects=False)
        assert response.status_code == 303
        replay = c.get(identity.CALLBACK, params=params, follow_redirects=False)
        assert replay.headers["location"].endswith("identity=failed")
        return str(response.headers["location"])

    other = browser()
    assert complete(other).endswith("identity=failed")
    assert complete(client, True, False).endswith("identity=failed")
    assert complete(client, True).endswith("identity=linked")
    assert client.get(root + "/links").json()["linked"] == ["github"]
    assert complete(other).endswith("identity=ok")
    profile = other.get("/v1/profile").json()
    assert profile["expires_at"] == profile["absolute_expiry"]
    assert other.get("/v1/profile").json()["email"] == details["email"]
    assert client.post(root + "/unlink", json=link).status_code == 204
    assert other.get("/v1/profile").status_code == 401


def test_read_only_and_file_confirmation(monkeypatch: pytest.MonkeyPatch) -> None:
    client = browser()
    creds = register(client)
    with database.engine.begin() as conn:
        conn.execute(
            text("UPDATE users SET role='viewer' WHERE email=:email"),
            {"email": creds["email"]},
        )
    assert client.get("/v1/profile").status_code == 200
    assert (
        client.post(
            "/v1/auth/identity/link",
            json={"provider": "sms", "password": creds["password"]},
        ).status_code
        == 403
    )
    monkeypatch.setattr(guards, "HOSTED", True)
    assert client.delete("/v1/knowledge/documents/" + str(uuid4())).status_code == 403
    assert client.post("/v1/auth/logout").status_code == 204
