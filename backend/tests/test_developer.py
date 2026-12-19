"""No real accounts, external requests or GitHub writes."""

import base64
import hashlib
import hmac
import json
import secrets
from datetime import timedelta
from urllib.parse import parse_qs, urlparse
from uuid import UUID

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app import database
from app.auth import now
from app.developer import client, diagnostics, service
from app.developer.analysis import project_context, review
from app.models import GitRepository, Handoff, Integration
from tests.conftest import browser, register
from tests.test_knowledge import run, upload
from tests.test_orchestrator import send

ROOT = "/v1/github"
REPOS = ROOT + "/repositories"
SELECTION = dict(installation=8, remote=77)
BASE = "/repos/studio/atlas"


@pytest.fixture()
def mock(monkeypatch: pytest.MonkeyPatch) -> client.JSON:
    monkeypatch.setenv("GITHUB_READ_JOB_LOGS", "0")
    state: client.JSON = {
        "access": secrets.token_urlsafe(32),
        "hook": secrets.token_urlsafe(32),
        "calls": [],
    }
    for k in ("GITHUB_CLIENT_ID", "GITHUB_CLIENT_SECRET"):
        monkeypatch.setenv(k, secrets.token_hex(18))
    monkeypatch.setenv("GITHUB_WEBHOOK_SECRET", state["hook"])

    def handle(r: httpx.Request) -> httpx.Response:
        assert r.url.host in ("github.com", "api.github.com")
        path = r.url.path
        state["calls"].append(path)
        if path == "/login/oauth/access_token":
            return httpx.Response(
                200,
                json=dict(
                    access_token=state["access"],
                    refresh_token=secrets.token_urlsafe(32),
                    expires_in=3600,
                ),
            )
        if path.endswith("/grant"):
            assert r.method == "DELETE"
            return httpx.Response(204)
        assert (
            r.method == "GET"
            and r.headers["Authorization"] == "Bearer " + state["access"]
        )
        if state.get("error"):
            return httpx.Response(state["error"], text=state["access"])
        run_data = dict(
            workflow_id=1,
            name="Unit checks",
            status="completed",
            conclusion="failure",
            head_branch="main",
            run_started_at="2026-01-01T00:00:00Z",
            updated_at="2026-01-01T00:02:00Z",
        )
        pr = dict(
            number=3,
            title="Index caching",
            head={"sha": "abc"},
            draft=False,
            state="open",
            changed_files=1,
        )
        values: client.JSON = {
            "/user": dict(id=7, login="reader"),
            "/user/installations": {
                "installations": [dict(id=8, account={"login": "studio"})]
            },
            "/user/installations/8/repositories": {
                "repositories": []
                if state.get("removed")
                else [dict(id=77, full_name="studio/atlas")]
            },
            "": dict(
                id=77,
                full_name="studio/atlas",
                default_branch="main",
                description="An index",
                size=40,
                pushed_at="2026-01-01",
            ),
            "/git/trees/main": {"tree": [{"path": "backend"}, {"path": "cache.py"}]},
            "/languages": {"Python": 100},
            "/readme": {
                "encoding": "base64",
                "content": base64.b64encode(b"Setup for Atlas").decode(),
            },
            "/issues": [
                dict(number=i, title="Cache crash after update", labels=[])
                for i in (1, 2)
            ],
            "/pulls": [pr],
            "/pulls/3": pr,
            "/pulls/3/files": [
                {
                    "filename": "cache.py",
                    "patch": "@@ -10,1 +10,2 @@\n line\n+except Exception: pass",
                }
            ],
            "/commits": [
                dict(
                    sha="abcdef",
                    commit=dict(
                        message="Rebuild index", committer={"date": "2026-01-01"}
                    ),
                )
            ],
            "/actions/runs": {
                "workflow_runs": [dict(id=i, **run_data) for i in (5, 4)]
            },
            "/check-runs/92/annotations": [
                dict(message="AssertionError " + state["access"])
            ],
            "/deployments": [dict(id=9, environment="test")],
            "/deployments/9/statuses": [{"state": "success"}],
            "/dependabot/alerts": [
                {
                    "security_vulnerability": {
                        "package": {"name": "example"},
                        "severity": "low",
                        "vulnerable_version_range": "<2",
                    }
                }
            ],
        }
        if path.endswith("/jobs"):
            return httpx.Response(
                200,
                json={
                    "jobs": [
                        dict(
                            id=15,
                            conclusion="failure",
                            check_run_url="/check-runs/92",
                            steps=[
                                dict(
                                    number=4,
                                    name="pytest " + state["access"],
                                    conclusion="failure",
                                )
                            ],
                        )
                    ]
                },
            )
        return httpx.Response(200, json=values.get(path.removeprefix(BASE), []))

    monkeypatch.setattr(
        client, "transport", lambda: httpx.Client(transport=httpx.MockTransport(handle))
    )
    return state


def connected() -> TestClient:
    c = browser()
    register(c)
    url = c.post(ROOT + "/connect").json()["url"]
    params = parse_qs(urlparse(url).query)
    assert params["code_challenge_method"] == ["S256"]
    callback = ROOT + "/callback?code=fixture&state="
    assert c.get(callback + "wrong").status_code == 400
    dest = callback + params["state"][0]
    assert "connected" in c.get(dest, follow_redirects=False).headers["location"]
    assert c.get(dest).status_code == 400
    return c


def selected(c: TestClient) -> str:
    r = c.post(REPOS, json=SELECTION)
    assert r.status_code == 201, r.text
    return REPOS + "/" + str(r.json()["id"])


def test_connection_and_failures(mock: client.JSON) -> None:
    assert browser().get(ROOT).status_code == 401
    c = connected()
    owner = UUID(c.get("/v1/profile").json()["id"])
    with Session(database.engine) as db, db.begin():
        database.set_owner(db, owner)
        assert mock["access"].encode() not in bytes(
            db.scalar(
                text("select credential from integrations where provider='github'")
            )
        )
        row = db.scalar(select(Integration).where(Integration.provider == "github"))
        assert row
        row.credential = json.dumps({**json.loads(row.credential), "expires": 0})
    assert c.get(ROOT + "/choices").json()[0]["name"] == "studio"
    assert mock["calls"].count("/login/oauth/access_token") == 2
    assert c.post(REPOS, json=dict(installation=8, remote=98)).status_code == 403
    path = selected(c)
    assert c.post(REPOS, json=SELECTION).status_code == 409
    for error in [429, 500]:
        mock["error"] = error
        response = c.post(path + "/sync")
        assert response.status_code == (429 if error == 429 else 502)
        assert (
            mock["access"] not in response.text and not c.get(path).json()["snapshot"]
        )
    mock["error"] = 0
    mock["removed"] = True
    assert c.post(path + "/sync").status_code == 403
    assert c.delete(ROOT + "/connection").json()["revoked"]
    assert c.get(path).status_code == 404 and not c.get(ROOT).json()["login"]


def test_sync_review_ownership_and_notifications(mock: client.JSON) -> None:
    c = connected()
    other = connected()
    path = selected(c)
    assert c.post(path + "/sync").status_code == 204
    assert c.post(path + "/sync").status_code == 429
    result = c.get(path)
    assert mock["access"] not in result.text
    data = result.json()
    p = data["snapshot"][0]
    assert (
        p["commits"][0]["title"] == "Rebuild index" and p["readme"] == "Setup for Atlas"
    )
    assert (
        p["alerts"][0]["name"] == "example"
        and p["deployments"][0]["state"] == "success"
    )
    assert any(x["duplicates"] and x["category"] == "bug" for x in data["issue"])
    assert data["run"][0]["seconds"] == 120 and data["run"][0]["repeated"] == 2
    assert "assertion" in data["run"][0]["reason"]
    assert c.post(path + "/pulls/3/review").json()["findings"][0]["line"] == 11
    assert c.post(path + "/pulls/9/review").status_code == 404
    assert "studio/atlas" in send(c, "Review GitHub")["trace"]["answer"]
    assert c.post(path + "/read").is_success
    assert c.patch(
        path, json=dict(phase="Beta", blocker="Tests", monitored=True)
    ).is_success
    assert c.post(path + "/milestones", json=dict(title="Release")).is_success
    assert other.get(path).status_code == 404 and other.delete(path).status_code == 404
    for endpoint in ("/sync", "/pulls/3/review", "/read"):
        assert other.post(path + endpoint).status_code == 404
    raw = json.dumps({"repository": {"id": 77}, "installation": {"id": 8}}).encode()
    assert c.post("/hooks/github", content=raw).status_code == 403
    headers = {
        "X-Hub-Signature-256": "sha256="
        + hmac.new(mock["hook"].encode(), raw, hashlib.sha256).hexdigest()
    }
    for _ in range(2):
        assert (
            browser().post("/hooks/github", content=raw, headers=headers).status_code
            == 202
        )
    with Session(database.engine) as db, db.begin():
        database.set_owner(db, UUID(c.get("/v1/profile").json()["id"]))
        repo = db.get(GitRepository, UUID(path.split("/")[-1]))
        assert repo and repo.delivery and repo.due
        repo.synced = now() - timedelta(hours=1)
        repo.due = now() - timedelta(seconds=1)
    service.tick()
    again = c.get(path).json()
    assert len(again["snapshot"]) == 2 and sum(r["unread"] for r in again["alert"]) == 1
    assert c.delete(path).is_success


def test_handoff_gate_and_rag(mock: client.JSON) -> None:
    c = connected()
    path = selected(c)
    assert c.post(path + "/sync").is_success
    group = c.post("/v1/knowledge/collections", json={"name": "Atlas"}).json()["id"]
    upload(
        c,
        b"Index caching requires fresh timestamps.",
        "design.txt",
        "?collection=" + group,
    )
    run()
    task = c.post(
        path + "/handoffs", json={"goal": "Index caching", "collection": group}
    ).json()
    assert "design.txt" in task["prompt"] and "fresh timestamps" not in task["prompt"]
    url = ROOT + "/handoffs/" + task["id"]
    body = dict(approve=True, digest=task["digest"])
    report = dict(status="completed", report="User verified")
    assert c.post(url + "/report", json=report).status_code == 409
    assert connected().post(url + "/decision", json=body).status_code == 404
    assert (
        c.post(url + "/decision", json=dict(approve=True, digest="0" * 64)).status_code
        == 409
    )
    assert c.post(url + "/decision", json=body).json()["status"] == "approved"
    assert c.post(url + "/decision", json=body).status_code == 409
    assert c.post(url + "/report", json=report).is_success
    assert c.get(path).json()["tasks"][0]["report"] == "User verified"
    with Session(database.engine) as db:
        database.set_owner(db, UUID(c.get("/v1/profile").json()["id"]))
        assert db.scalar(select(Handoff.status)) == "completed"


def test_static_signals() -> None:
    earlier = {
        "readme": "Stale document",
        "roadmap": ["Fix cache invalidation.", "Review unrelated billing."],
    }
    current = {"readme": "Cache invalidation uses version stamps.", "roadmap": []}
    result = project_context(
        "cache invalidation", [("today", current), ("yesterday", earlier)]
    )
    assert [hit["source"] for hit in result] == ["README", "Earlier analysis"]
    assert not project_context(
        "spaceships", [("today", current), ("yesterday", earlier)]
    )
    rows = review(
        [
            {
                "filename": "module.py",
                "patch": "@@ -1 +6,4 @@\n-old\n+verify = False\n+time.sleep(3)\n+# TODO",
            }
        ],
        1,
    )
    assert [r["line"] for r in rows] == [6, 7, 8, None]
    assert all(r["reason"] and r["evidence"] for r in rows)


def test_rejected_and_expired_handoffs(mock: client.JSON) -> None:
    c = connected()
    repo = selected(c)
    assert c.post(repo + "/sync").is_success
    for expired in (True, False):
        task = c.post(repo + "/handoffs", json={"goal": "Regression checks"}).json()
        url = ROOT + "/handoffs/" + task["id"]
        if expired:
            with Session(database.engine) as db, db.begin():
                database.set_owner(db, UUID(c.get("/v1/profile").json()["id"]))
                row = db.get(Handoff, UUID(task["id"]))
                assert row
                row.expires = now() - timedelta(minutes=5)
        res = c.post(url + "/decision", json=dict(digest=task["digest"], approve=False))
        assert res.status_code == (409 if expired else 200)
        assert (
            c.post(
                url + "/report", json={"status": "completed", "report": "done"}
            ).status_code
            == 409
        )
    assert c.post(repo + "/issues", json={}).status_code in (404, 405)
    assert c.post(repo + "/pulls/3/merge", json={}).status_code in (404, 405)
    assert c.post(repo + "/pulls/3/comments", json={}).status_code in (404, 405)
    assert send(c, "Close the issue on GitHub")["status"] == "blocked"


def test_review_retrieval_and_diagnostics(monkeypatch: pytest.MonkeyPatch) -> None:
    rows = review(
        [dict(filename="cache.py", patch="@@ -2 +3,1 @@\n+cache.invalidate(stale)")], 4
    )
    assert any(r["line"] == 3 and "stale reads" in r["reason"] for r in rows)
    secret = secrets.token_hex(16)
    output = diagnostics.classify("ModuleNotFoundError " + secret)
    assert "module" in output and secret not in output
    assert not diagnostics.read_redirect("https://example.com/invalid")
    assert not diagnostics.read_redirect("http://example.blob.core.windows.net/invalid")
    monkeypatch.setenv("GITHUB_READ_JOB_LOGS", "1")
    target = "https://example.blob.core.windows.net/logs?sig=" + secret

    def fake(r: httpx.Request) -> httpx.Response:
        assert r.headers["Authorization"] == "Bearer " + secret
        return httpx.Response(302, headers={"Location": target})

    with httpx.Client(transport=httpx.MockTransport(fake)) as c:
        monkeypatch.setattr(
            diagnostics,
            "read_redirect",
            lambda u: (
                diagnostics.classify("AssertionError " + secret) if u == target else ""
            ),
        )
        result = diagnostics.job_signal(
            c, secret, client.API + "/repos/studio/atlas/actions/jobs/15/logs"
        )
        assert "assertion" in result and secret not in result


def test_revoke_failure_and_cleanup(
    mock: client.JSON, monkeypatch: pytest.MonkeyPatch
) -> None:
    c = connected()
    key = selected(c)
    assert c.post(key + "/sync").is_success
    run_id = send(c, "Review GitHub")["id"]
    monkeypatch.setenv("GITHUB_CLIENT_SECRET", "")
    assert c.delete(ROOT + "/connection").json() == {"revoked": False}
    assert c.get(key).status_code == 404
    assert "studio/atlas" not in c.get("/v1/chat/runs/" + run_id).text
