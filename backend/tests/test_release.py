from secrets import token_urlsafe
from uuid import uuid4

import pytest
from cryptography.fernet import Fernet

from app import auth, guards, operations
from app.config import check_environment
from app.knowledge import api
from app.orchestration import provider
from tests.conftest import browser, register
from tests.test_knowledge import DOC, upload
from tests.test_workflows import account, advance, start


def test_separate_preference_updates_across_sessions() -> None:
    a, b = browser(), browser()
    credentials = register(a)
    assert b.post("/v1/auth/login", json=credentials).is_success
    path = "/v1/dashboard/preferences"
    stale = b.put(path, json=dict(target=95, skills="Python")).json()
    assert a.put(
        path, json=dict(disabled_agents=["research"], allow_model=False)
    ).is_success
    assert b.put(path, json={**stale, "theme": "light"}).status_code == 409
    assert b.put(path, json=dict(theme="light")).is_success
    state = a.get("/v1/dashboard").json()["preferences"]
    assert state == {
        **stale,
        "theme": "light",
        "allow_model": False,
        "disabled_agents": ["research"],
    }
    assert b.put(path, json=dict(skills="SQL")).is_success
    assert a.put(path, json=dict(disabled_agents=["gate"])).json()["skills"] == "SQL"


def test_hosted_config() -> None:
    env = dict(
        NEXUS_ENV="production",
        NEXUS_DOMAIN="app.example.org",
        POSTGRES_DB="nexus_production",
        POSTGRES_HOST="db.example.org",
        POSTGRES_USER="runtime",
        POSTGRES_PASSWORD=token_urlsafe(32),
        INTEGRATION_KEY=Fernet.generate_key().decode(),
        COOKIE_SECURE="true",
        PGSSLROOTCERT="/ca.pem",
    )
    assert check_environment(env) == "https://app.example.org"
    for key, val in [
        ("POSTGRES_DB", "nexus_staging"),
        ("POSTGRES_HOST", "db"),
        ("COOKIE_SECURE", "false"),
        ("NEXUS_DOMAIN", "app.example.org/path"),
        ("GOOGLE_REDIRECT_URI", "http://localhost"),
        ("POSTGRES_PASSWORD", ""),
        ("NEXUS_WORKFLOW_WORKER", "0"),
        ("PGSSLROOTCERT", ""),
        ("NEXUS_ENV", "prd"),
    ]:
        with pytest.raises(RuntimeError):
            check_environment({**env, key: val})


def test_readiness_and_opaque_errors(monkeypatch: pytest.MonkeyPatch) -> None:
    c = browser()
    assert c.get("/ready").status_code == 200
    monkeypatch.setattr(operations, "HOSTED", True)
    assert c.get("/ready").status_code == 503
    assert "workers" in c.get("/internal/metrics").json()["alerts"]
    monkeypatch.setattr(guards, "HOSTED", True)
    assert (
        c.get("/internal/metrics", headers={"X-Real-IP": "127.0.0.1"}).status_code
        == 404
    )
    monkeypatch.setattr(auth, "HOSTED", True)
    assert (
        c.post(
            "/v1/auth/register",
            json=dict(
                email="reader@example.com",
                display_name="Reader",
                password=token_urlsafe(),
            ),
        ).status_code
        == 403
    )

    def problem() -> bool:
        raise ValueError("private stack detail")

    monkeypatch.setattr(operations, "probe", problem)
    res = c.get("/ready")
    assert res.status_code == 500 and "private" not in res.text
    assert res.headers["x-frame-options"] == "DENY"


def test_owner_settings_and_quota(monkeypatch: pytest.MonkeyPatch) -> None:
    c, other = account(), account()
    path = "/v1/dashboard"
    assert c.put(
        path + "/preferences",
        json=dict(disabled_agents=["research"], allow_model=False),
    ).is_success
    assert c.put(path + "/preferences", json=dict(theme="light")).is_success
    state = c.get(path).json()
    assert not next(a for a in state["agents"] if a["key"] == "research")["enabled"]
    assert next(a for a in other.get(path).json()["agents"] if a["key"] == "research")[
        "enabled"
    ]
    run = start(c, dict(tool="research.search", retries=0))
    advance(c)
    assert c.get(run).json()["status"] == "FAILED"
    assert c.get(path).json()["system"]["failed"] == 1
    assert other.get(path).json()["system"]["failed"] == 0

    def ask() -> int:
        return int(
            c.post(
                "/v1/chat/messages",
                json=dict(
                    request_id=str(uuid4()),
                    instruction="What should I do today?",
                    use_model=True,
                ),
            ).status_code
        )

    assert ask() == 403
    assert c.put(path + "/preferences", json=dict(allow_model=True)).is_success
    monkeypatch.setattr(provider, "configured", lambda: None)
    monkeypatch.setattr("app.config.MODEL_REQUESTS", 1)
    assert ask() == 202
    assert ask() == 429
    assert c.get(path).json()["system"]["model_requests"] == 1
    monkeypatch.setattr(api, "LIBRARY_MB", 1)
    doc = upload(c, b"data " * 110000)
    upload(c, b"more " * 110000, status=413)
    assert c.get(path).json()["system"]["used"] == 550000
    assert c.delete(DOC + "/" + doc["id"]).is_success
    assert other.get(path).json()["system"]["used"] == 0
