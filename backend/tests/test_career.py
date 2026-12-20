"""Only synthetic fixtures. Live public-board checks run separately."""

import json
import time
from datetime import date, timedelta
from io import BytesIO
from uuid import UUID
from zipfile import ZipFile

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.orm import Session

from app import database
from app.auth import now
from app.career import discovery, documents, practice, service, sources
from app.career.contracts import Board, Candidate, Json, Settings
from app.career.matching import compatibility
from app.google.mail import analyze
from app.models import GoogleMail, Opportunity
from tests.conftest import browser, register
from tests.test_orchestrator import send
from tests.test_search import pdf

C = "/v1/career"
R = C + "/resumes"
B = Board(provider="greenhouse", slug="fixture", company="Fixture Labs")
ROLE = {
    "title": "Junior Backend Developer",
    "company": "Fixture Labs",
    "location": "India",
    "mode": "Remote",
    "experience": "Fresher",
    "skills": "Python, SQL",
    "url": "https://example.org/fixture",
    "description": "Preferred: Docker",
}
CV = "Summary\nFixture applicant\nSkills\nPython, SQL\nEducation\nBachelor\nProjects\nPython service\nAchievements\nExample only"


def docx() -> bytes:
    data = BytesIO()
    with ZipFile(data, "w") as z:
        z.writestr(
            "[Content_Types].xml",
            '<Types><Override ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
        )
        z.writestr(
            "word/document.xml",
            '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'
            + "".join(
                "<w:p><w:r><w:t>" + line + "</w:t></w:r></w:p>"
                for line in CV.splitlines()
            )
            + "</w:body></w:document>",
        )
    return data.getvalue()


def user() -> TestClient:
    c = browser()
    register(c)
    return c


def identity(c: TestClient) -> UUID:
    return UUID(c.get("/v1/profile").json()["id"])


def upload(
    c: TestClient, kind: str = "txt", raw: bytes = CV.encode()
) -> httpx.Response:
    result: httpx.Response = c.post(
        R,
        content=raw,
        headers={
            "content-type": "application/octet-stream",
            "X-Filename": "test." + kind,
        },
    )
    return result


@pytest.mark.parametrize("kind", ["txt", "pdf", "docx"])
def test_private_versions_and_corrections(kind: str) -> None:
    c = user()
    data = {"pdf": pdf(CV), "txt": CV.encode(), "docx": docx()}[kind]
    result = upload(c, kind, data)
    assert result.status_code == 201, result.text
    path = R + "/" + result.json()["id"]
    item = c.get(path).json()
    assert item["profile"]["skills"] == "Python, SQL" and item["lines"]["skills"] == 3
    assert c.get(C).json()["current"] is None
    assert c.get(path + "/file").content == data
    other = user()
    assert other.get(path).status_code == 404
    assert other.put(path, json={"skills": "Rust"}).status_code == 404
    assert other.delete(path).status_code == 404
    assert c.put(path, json={**item["profile"], "skills": "SQL", "years": 1}).is_success
    assert c.get(path).json()["profile"]["skills"] == "SQL"
    assert c.get(C).json()["current"] == item["id"]
    assert upload(c, kind, data).status_code == 409
    with Session(database.engine) as db:
        database.set_owner(db, identity(c))
        original, profile = db.execute(
            text("select original,profile from resumes")
        ).one()
        assert b"Fixture applicant" not in original and b"SQL" not in profile
    assert c.delete(path).is_success
    assert c.get(path).status_code == 404


def test_invalid_files() -> None:
    c = user()
    assert upload(c, "exe").status_code == 415
    assert upload(c, "txt", b"a" * (documents.MAX_BYTES + 1)).status_code == 413
    for kind, content in (
        ("pdf", b"invalid"),
        ("docx", b"PK\x03\x04bad"),
        ("txt", b"hello\x00world"),
    ):
        assert upload(c, kind, content).status_code == 422


def feed() -> Json:
    return {
        "id": 42,
        "title": ROLE["title"],
        "company_name": B.company,
        "location": {"name": "India Remote"},
        "content": "<p>Required: Python and SQL</p><p>Preferred: Docker</p>",
        "absolute_url": ROLE["url"],
        "first_published": "2020-01-04T00:00:00Z",
    }


@pytest.mark.parametrize("provider", ["greenhouse", "lever"])
def test_feed_adapters(provider: str, monkeypatch: pytest.MonkeyPatch) -> None:
    def reply(r: httpx.Request) -> httpx.Response:
        assert r.method == "GET" and "authorization" not in r.headers
        if r.url.path == "/robots.txt":
            return httpx.Response(200, text="User-agent: *\nAllow: /")
        assert r.url.host == (
            "api.lever.co" if provider == "lever" else "boards-api.greenhouse.io"
        )
        return httpx.Response(
            200,
            json={"jobs": [feed()]}
            if provider == "greenhouse"
            else [
                {
                    "id": "fixture",
                    "text": "Engineer",
                    "createdAt": 1700000000000,
                    "hostedUrl": ROLE["url"],
                    "descriptionPlain": "Required: Python",
                }
            ],
        )

    original = httpx.Client
    monkeypatch.setattr(
        httpx,
        "Client",
        lambda **kwargs: original(transport=httpx.MockTransport(reply)),
    )
    monkeypatch.setattr(time, "sleep", lambda _: None)
    row = sources.fetch(B.model_copy(update={"provider": provider}))[0]
    assert row["published"] == ("2020-01-04" if provider == "greenhouse" else "")
    assert "Python" in row["required"]


def test_discovery_history_and_freshness(monkeypatch: pytest.MonkeyPatch) -> None:
    c = user()
    assert c.put(C + "/settings", json={"boards": [B.model_dump()]}).is_success
    assert (
        c.put(
            C + "/settings", json={"boards": [{**B.model_dump(), "slug": "../private"}]}
        ).status_code
        == 422
    )
    row = sources.normalize(B, feed())
    monkeypatch.setattr(
        sources,
        "fetch",
        lambda board: [
            row,
            row,
            {**row, "key": "extra", "url": row["url"] + "?utm_source=test"},
        ],
    )
    assert c.post(C + "/discover").json()[B.key]["new"] == 1
    assert c.post(C + "/discover").status_code == 429
    data = c.get(C).json()
    assert (
        len(data["jobs"]) == 1
        and data["analytics"]["new"] == 1
        and data["analytics"]["fresh"] == 0
    )
    assert data["jobs"][0]["match"]["optional"] == ["docker"]
    owner = identity(c)
    with Session(database.engine) as db, db.begin():
        database.set_owner(db, owner)
        assert discovery.ingest(db, owner, B, [row])["updated"] == 0
        assert (
            discovery.ingest(db, owner, B, [{**row, "description": "Changed"}])[
                "updated"
            ]
            == 1
        )
        assert discovery.ingest(db, owner, B, [])["unlisted"] == 1
    result = c.get(C).json()["jobs"][0]
    assert result["match"]["closed"] and result["first"] == data["today"]
    path = C + "/jobs/" + result["id"]
    assert len(c.get(path).json()["history"]) == 3


def test_score_interests_are_not_credentials() -> None:
    j = Opportunity(**ROLE, status="Saved", listing={}, notes="")
    score = compatibility(
        j,
        Candidate(skills="Python", projects="Python service"),
        Settings(),
        date(2026, 1, 1),
        {},
    )
    assert score["matched"] == ["python"] and score["missing"] == ["sql"]
    assert score["optional"] == ["docker"]
    assert score["points"]["required"] == 17.5
    assert score["score"] == round(sum(score["points"].values()))
    assert score["score"] == 59
    assert (
        compatibility(
            j, Candidate(skills="Python, SQL, Docker"), Settings(), date(2026, 1, 1), {}
        )["score"]
        > score["score"]
    )


def test_tracking_kit_mail_and_interview() -> None:
    c = user()
    rid = upload(c).json()["id"]
    assert c.put(
        R + "/" + rid, json={"skills": "Python, SQL", "summary": "Fixture summary"}
    ).is_success
    key = c.post("/v1/dashboard/jobs", json=ROLE).json()["id"]
    path = C + "/jobs/" + key
    other = user()
    assert other.get(path).status_code == 404
    assert other.put(path, json={"stage": "Applied"}).status_code == 404
    alien = upload(other).json()["id"]
    assert c.put(path, json={"stage": "Applied", "resume": alien}).status_code == 404
    assert c.put(
        path, json={"stage": "Applied", "resume": rid, "follow_up": "2020-01-01"}
    ).is_success
    assert c.get(C).json()["analytics"]["due"] == [key]
    facts = analyze(
        {
            "payload": {
                "headers": [
                    {"name": "Subject", "value": "Online assessment at Fixture Labs"}
                ]
            }
        }
    )
    with Session(database.engine) as db, db.begin():
        owner = identity(c)
        database.set_owner(db, owner)
        db.add(
            GoogleMail(
                owner_id=owner,
                remote_id="fixture",
                received=now(),
                category=facts["category"],
                important=True,
                unread=True,
                facts=json.dumps(facts),
            )
        )
    item = c.get(path).json()
    assert item["mail"][0]["category"] == "Assessments"
    assert "Fixture summary" in item["kit"]["cover"]
    assert any(q["key"] == "API" for q in item["kit"]["questions"])
    assert c.post(
        path + "/practice",
        json={"key": "API", "answer": "First use a unique key. Then test retries."},
    ).is_success
    assert c.get(path).json()["history"][0]["kind"] == "Mock interview"
    assert send(c, "Compare my resume with job requirements")["status"] == "completed"
    assert (
        "Practice only" in send(c, "Prepare job interview questions")["trace"]["answer"]
    )
    assert send(c, "Submit application")["status"] == "blocked"
    assert (
        c.post(
            "/v1/google/reviews",
            json={
                "action": "send",
                "recipient": "test@example.org",
                "subject": "Hi",
                "body": "No",
            },
        ).status_code
        == 409
    )
    report = c.post(C + "/reports/daily").json()
    assert report["mail_categories"] == {"Assessments": 1}
    assert (
        report["jobs"][0]["url"] == ROLE["url"]
        and report["jobs"][0]["stage"] == "Applied"
    )


def test_scheduler_retries_and_lock(monkeypatch: pytest.MonkeyPatch) -> None:
    c = user()
    owner = identity(c)
    config = {
        "boards": [B.model_dump()],
        "scheduled": True,
        "timezone": "UTC",
        "at": (now() + timedelta(hours=2)).strftime("%H:%M"),
    }
    assert c.put(C + "/settings", json=config).is_success

    def due() -> None:
        with Session(database.engine) as db, db.begin():
            database.set_owner(db, owner)
            service.state_for(db, owner, True).next_run = now() - timedelta(minutes=1)

    def fail(board: Board) -> list[Json]:
        raise sources.FeedError("HTTP 429")

    monkeypatch.setattr(sources, "fetch", fail)
    due()
    with Session(database.engine) as db:
        database.set_owner(db, owner)
        service.state_for(db, owner, True)
        discovery.tick()
        assert c.post(C + "/discover").status_code == 409
    discovery.tick()
    partial = c.get(C).json()
    assert partial["monitor"]["retry"] == [B.key]
    assert all(
        r["coverage"] == [{"board": B.key, "error": "HTTP 429"}]
        for r in partial["reports"]
    )
    assert c.put(C + "/settings", json={**config, "interests": "Python"}).is_success
    assert c.get(C).json()["next_run"] == partial["next_run"]
    monkeypatch.setattr(sources, "fetch", lambda b: [sources.normalize(b, feed())])
    due()
    discovery.tick()
    data = c.get(C).json()
    assert data["monitor"]["evaluated"] == 1 and len(data["reports"]) == 2
    assert all(r["new"] == 1 for r in data["reports"])
    assert all(
        r["coverage"] == [{"board": B.key, "error": None}] for r in data["reports"]
    )
    assert c.put(C + "/settings", json={**config, "scheduled": False}).is_success
    assert not c.get(C).json()["next_run"]


def test_manual_refresh_completes_overdue_reports(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    c = user()
    owner = identity(c)
    config = {"boards": [B.model_dump()], "scheduled": True}
    assert c.put(C + "/settings", json=config).is_success
    with Session(database.engine) as db, db.begin():
        database.set_owner(db, owner)
        service.state_for(db, owner, True).next_run = now() - timedelta(minutes=1)
    calls: list[str] = []

    def fetch(board: Board) -> list[Json]:
        calls.append(board.key)
        return [sources.normalize(board, feed())]

    monkeypatch.setattr(sources, "fetch", fetch)
    assert c.post(C + "/discover").is_success
    discovery.tick()
    assert calls == [B.key]
    reports = c.get(C).json()["reports"]
    assert {r["period"] for r in reports} == {"daily", "weekly"}
    assert all(r["new"] == 1 for r in reports)


def test_delayed_retry_includes_all_boards_on_next_daily_run(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    c = user()
    owner = identity(c)
    other = B.model_copy(update={"slug": "second"})
    assert c.put(
        C + "/settings",
        json={"boards": [B.model_dump(), other.model_dump()], "scheduled": True},
    ).is_success
    with Session(database.engine) as db, db.begin():
        database.set_owner(db, owner)
        state = service.state_for(db, owner, True)
        state.next_run = now() - timedelta(hours=3)
        state.monitor = {
            "retry": [B.key],
            "failures": 1,
            "daily_at": (now() - timedelta(minutes=1)).isoformat(),
        }
    calls: list[str] = []

    def empty(board: Board) -> list[Json]:
        calls.append(board.key)
        return []

    monkeypatch.setattr(sources, "fetch", empty)
    discovery.tick()
    assert calls == [B.key, other.key]
    assert not c.get(C).json()["monitor"]["retry"]


def test_late_interview_and_version_removal() -> None:
    c = user()
    rid = upload(c).json()["id"]
    key = c.post("/v1/dashboard/jobs", json=ROLE).json()["id"]
    path = C + "/jobs/" + key
    assert c.put(
        path,
        json={
            "stage": "Applied",
            "deadline": "2020-01-01",
            "resume": rid,
            "follow_up": "2020-02-01",
            "notes": "keep this",
        },
    ).is_success
    updated = c.put(
        path,
        json={
            "stage": "Interview scheduled",
            "interview": (now() + timedelta(days=3)).isoformat(),
        },
    ).json()
    assert (
        updated["resume"] == rid
        and updated["applied"]
        and updated["notes"] == "keep this"
    )
    data = c.get(C).json()["analytics"]
    assert data["due"] == data["upcoming"] == [key]
    assert c.delete(R + "/" + rid).is_success
    assert (
        c.put(path, json={"stage": "Rejected", "interview": None}).json()["resume"]
        is None
    )
    data = c.get(C).json()["analytics"]
    assert data["interviews"] == 1 and not data["due"] and not data["upcoming"]


def test_rank_publication_and_manual_fields() -> None:
    c = user()
    owner = identity(c)
    c.post("/v1/dashboard/jobs", json=ROLE)
    row = sources.normalize(B, {**feed(), "title": "Imported title"})
    with Session(database.engine) as db, db.begin():
        database.set_owner(db, owner)
        discovery.ingest(db, owner, B, [row])
        discovery.ingest(db, owner, B, [{**row, "title": "Another board title"}])
    jobs = c.get(C).json()["jobs"]
    assert len(jobs) == 1 and jobs[0]["title"] == ROLE["title"]
    job = Opportunity(**ROLE, status="Saved", listing=row, notes="")

    def rank(day: int) -> Json:
        return compatibility(job, Candidate(), Settings(), date(2020, 1, day), {})

    assert not rank(3)["fresh"] and rank(4)["fresh"] and not rank(11)["fresh"]
    assert rank(4)["rank"] == rank(11)["rank"] + 5


def test_blocked_boards_and_document_content(monkeypatch: pytest.MonkeyPatch) -> None:
    def reply(r: httpx.Request) -> httpx.Response:
        assert r.url.path == "/robots.txt"
        return httpx.Response(200, text="User-agent: *\nDisallow: /")

    client = httpx.Client
    monkeypatch.setattr(
        httpx, "Client", lambda **kwargs: client(transport=httpx.MockTransport(reply))
    )
    with pytest.raises(sources.FeedError, match="restricted"):
        sources.fetch(B)
    raw = BytesIO(docx())
    with ZipFile(raw, "a") as archive:
        archive.writestr("word/vbaProject.bin", b"fixture")
    with pytest.raises(ValueError):
        documents.parse(raw.getvalue(), "docx")
    assert (
        sources.requirements("We have operated for 12 years. Let's go.")["years"]
        is None
    )
    assert not documents.detect("We go the rest of the way")
    data = sources.requirements(
        "Our AI company\nRequired: Python\nPreferred: SQL\nBenefits\nCloud"
    )
    assert data["required"] == ["Python"] and data["preferred"] == ["SQL"]
    assert data["mentions"] == ["AI", "Cloud"]


@pytest.mark.parametrize(
    ("subject", "kind"),
    [
        ("Follow up about interview", "Follow-ups"),
        ("Interview invitation", "Interviews"),
        ("Offer letter after your interview", "Offers"),
        ("Your application was rejected after interview", "Rejections"),
        ("Thank you for applying", "Confirmations"),
        ("Recruiter from Fixture Labs", "Recruiters"),
    ],
)
def test_mail_suggestions(subject: str, kind: str) -> None:
    facts = analyze(
        {
            "payload": {
                "headers": [{"name": "Subject", "value": subject + " · Fixture Labs"}]
            }
        }
    )
    assert facts["category"] == kind
    matches = service.mail_matches(Opportunity(**ROLE), [facts, facts])
    assert len(matches) == 1 and matches[0]["suggestion"]


def test_mock_feedback_on_unsafe_retry_assumption() -> None:
    j = Opportunity(**ROLE, status="Saved", listing={}, notes="")
    question = next(q for q in practice.bank(j) if q["key"] == "API")
    critique = practice.evaluate(question, "POST is always idempotent so just retry.")
    assert "retry key" in critique["accuracy"]
    assert "transaction" in critique["review"]
