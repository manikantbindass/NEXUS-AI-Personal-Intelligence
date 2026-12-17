"""Publisher responses are synthetic. Network checks run separately."""

import json
from datetime import UTC, datetime

import pytest
from fastapi.testclient import TestClient

from app.rbi import archive, evidence, registry, service, sources
from app.rbi.contracts import Publication
from tests.conftest import browser, register
from tests.test_orchestrator import send

ROOT = "/v1/rbi"
ITEM = {
    "title": "Test bank circular",
    "topic": "Banking",
    "category": "Circular",
    "url": "https://example.org/a?utm_medium=study",
    "institution": "Test bank",
    "published": "2025-11-10",
    "summary": "Synthetic example",
    "identifier": "test-x",
}
POINT = {
    "name": "Repo",
    "unit": "%",
    "period": "2025-11-01",
    "frequency": "Decision",
    "value": "5",
}
XML = b"""<rss><channel><item><title>Master Circular for banks</title><link>https://rbi.org.in/notice</link><pubDate>16 Dec, 2025 +0530</pubDate><description><![CDATA[<script>doBad()</script><p>Effective from 2026-01-01</p><p>Compliance deadline: 2026-02-02</p>]]></description></item><item><title>Foreign</title><link>https://example.org/</link><pubDate>2025-01-01</pubDate></item></channel></rss>"""


def account() -> TestClient:
    c = browser()
    register(c)
    return c


def test_access_and_provenance() -> None:
    assert browser().get(ROOT).status_code == 401
    c = account()
    assert c.get(ROOT).json()["items"] == []
    assert (
        c.post(ROOT + "/imports", json=[{**ITEM, "provider": "archive"}]).status_code
        == 422
    )
    assert (
        c.post(
            ROOT + "/imports", json=[{**ITEM, "url": "javascript:alert(1)"}]
        ).status_code
        == 422
    )
    assert c.post(ROOT + "/imports", json=[ITEM]).json()["added"] == 1
    assert (
        c.post(
            ROOT + "/imports", json=[{**ITEM, "url": "https://example.org/a"}]
        ).json()["unchanged"]
        == 1
    )
    assert (
        c.post(
            ROOT + "/imports",
            json=[{**ITEM, "url": "https://example.org/b", "summary": "A correction"}],
        ).json()["updated"]
        == 1
    )
    data = c.get(ROOT).json()
    assert len(data["items"]) == 2
    updated = next(x for x in data["items"] if x["current"])
    assert (
        updated["version"] == 2
        and "summary" in updated["changes"]
        and updated["origin"] == "Unverified import"
    )
    assert not account().get(ROOT).json()["items"]


def test_fetch_and_cooldown(monkeypatch: pytest.MonkeyPatch) -> None:
    calls = []

    def read(client: object, host: str, path: str, delay: int = 1) -> bytes:
        calls.append(path)
        return b"User-agent: *\nAllow: /" if path == "/robots.txt" else XML

    monkeypatch.setattr(sources, "get", read)
    c = account()
    path = ROOT + "/check/rbi-notices"
    assert c.post(ROOT + "/check/unknown").status_code == 404
    assert c.post(path).json()["added"] == 1
    assert c.post(path).status_code == 429
    assert calls == ["/robots.txt", "/notifications_rss.xml"]
    row = c.get(ROOT).json()["items"][0]
    assert "doBad" not in row["summary"]
    assert row["category"] == "Master Circular" and row["institution"] == "RBI"
    assert (row["published"], row["effective"], row["deadline"]) == (
        "2025-12-16",
        "2026-01-01",
        "2026-02-02",
    )
    monkeypatch.setattr(sources, "get", lambda *a: b"User-agent: *\nDisallow: /")
    result = c.post(ROOT + "/check/sebi").json()
    assert result["status"] == "Access restricted" and not result["success"]
    with pytest.raises(sources.FeedError):
        sources.rss("sebi", b"<!DOCTYPE rss><rss/>")


@pytest.mark.parametrize(
    "change",
    [
        {"unit": "USD"},
        {"period": "2026-02-31"},
        {"value": "NaN"},
        {"value": "-2"},
        {"frequency": "Annual", "period": "2025"},
    ],
)
def test_invalid_observation(change: dict[str, str]) -> None:
    assert (
        account()
        .post(ROOT + "/imports", json=[{**ITEM, "points": [{**POINT, **change}]}])
        .status_code
        == 422
    )


def test_series_and_api_dates() -> None:
    raw = [
        {"pages": 1, "lastupdated": "2026-01-06"},
        [
            dict(
                indicator={"id": "NY.GDP.MKTP.KD.ZG"},
                countryiso3code="IND",
                date="2024",
                value=2.1,
            )
        ],
    ]
    sample = sources.indicators("gdp", json.dumps(raw).encode())[0]
    assert not sample.published and sample.points[0].period == "2024"
    assert "2026-01-06" in sample.revision
    c = account()
    a = {**ITEM, "points": [POINT]}
    b = {
        **ITEM,
        "identifier": "test-y",
        "url": "https://example.org/c",
        "published": "2025-11-11",
        "points": [
            {**POINT, "value": "4.5"},
            {**POINT, "value": "4", "period": "2025-11-11"},
        ],
    }
    c.post(ROOT + "/imports", json=[a, b])
    data = c.get(ROOT).json()
    assert data["series"][0]["delta"] == "-0.5" and evidence.conflicts(data["items"])
    assert c.post(
        ROOT + "/reports", json={"period": "weekly", "end": "2025-11-11"}
    ).is_success
    report = c.get(ROOT).json()["reports"][0]["body"]
    assert (
        "https://example.org" in report
        and "differs" in report
        and "Unverified" in report
    )


def test_syllabus_and_practice() -> None:
    assert registry.syllabus(2026)["papers"] and not registry.syllabus(2027)["source"]
    c = account()
    assert c.post(ROOT + "/archive").json()["added"] == len(archive.reviewed())
    assert c.post(ROOT + "/archive").json()["added"] == 0
    for mode in ("MCQ", "MSQ", "Descriptive"):
        assert c.post(ROOT + "/practice", json={"mode": mode}).is_success
        q = c.get(ROOT).json()["exercises"][0]
        assert "answer" not in q and "solution" not in q
        path = ROOT + "/practice/" + q["id"]
        assert account().post(path, json={"answer": "A"}).status_code == 404
        if mode != "Descriptive":
            assert c.post(path, json={"answer": "AA"}).status_code == 422
        body = {
            "answer": "A"
            if mode != "Descriptive"
            else "Example 888888. Therefore check the source."
        }
        assert c.post(path, json=body).is_success
        assert c.post(path, json=body).status_code == 409
        done = c.get(ROOT).json()["exercises"][0]
        if mode == "Descriptive":
            assert "888888" in done["feedback"]["Factual accuracy"]
        else:
            assert done["outcome"] in ("Correct", "Incorrect") and done["solution"]
    assert len(c.get("/v1/dashboard").json()["study"]) == 3


def test_alerts_and_scheduling(monkeypatch: pytest.MonkeyPatch) -> None:
    c = account()
    day = c.get(ROOT).json()["today"]
    assert (
        c.put(ROOT + "/preferences", json={"feeds": {"unsafe": 6}}).status_code == 422
    )
    assert c.put(
        ROOT + "/preferences",
        json={"feeds": {"sebi": 24}, "reports": ["daily"], "at": "00:00"},
    ).is_success
    row = Publication.model_validate({**ITEM, "published": day})
    monkeypatch.setattr(sources, "fetch", lambda key: [row])
    service.tick()
    service.tick()
    service.tick()
    data = c.get(ROOT).json()
    assert data["alerts"] and len(data["reports"]) == 1
    assert c.get("/v1/dashboard").json()["finance_alerts"] == 1
    assert c.put(ROOT + "/preferences", json={"alerts": []}).is_success
    assert c.get("/v1/dashboard").json()["finance_alerts"] == 0
    assert not account().get(ROOT).json()["reports"]


def test_assistant() -> None:
    c = account()
    assert c.post(ROOT + "/archive").is_success
    for query in [
        "Explain UPI and CBDC",
        "Explain the impact of CRR changes",
        "Explain the latest RBI monetary policy",
        "Summarize the latest IMF World Economic Outlook",
    ]:
        step = send(c, query)["trace"]["steps"][0]
        assert step["tool"] == "rbi.sources" and step["result"]["sources"][0][
            "url"
        ].startswith("https://")
    answer = send(c, "Prepare 20 finance MCQs")["trace"]["steps"][0]["result"]
    assert answer["finance"]["count"] == 20
    assert not c.get(ROOT).json()["exercises"]


def test_document_identity_across_renames() -> None:
    c = account()
    for i, suffix in enumerate(["a", "b", "a"]):
        assert c.post(
            ROOT + "/imports",
            json=[
                {
                    **ITEM,
                    "url": f"https://example.org/{suffix}",
                    "identifier": "" if i == 2 else "test-x",
                    "points": [{**POINT, "value": str(i)}],
                }
            ],
        ).is_success
    records = c.get(ROOT).json()["items"]
    current = [x for x in records if x["current"]]
    assert len(current) == 1 and current[0]["version"] == 3
    assert "1 → 2 %" in str(current[0]["changes"])
    assert c.post(
        ROOT + "/imports",
        json=[{**ITEM, "identifier": "other", "url": "https://example.org/d"}],
    ).is_success
    assert (
        c.post(ROOT + "/imports", json=[{**ITEM, "identifier": "other"}]).status_code
        == 409
    )


def test_explicit_rates_only() -> None:
    body = "Policy repo rate: 5.75 per cent\nBank rate: 6%\nMSF rate: 4% or 6%"
    assert sources.decisions(body) == []
    assert [
        p.name for p in sources.decisions("Decision date: 2025-02-20\n" + body)
    ] == ["Repo", "Bank rate"]
    assert (
        sources.decisions("Decision date: 2025-02-20\n" + body + "\nBank rate: 7%")[
            0
        ].name
        == "Repo"
    )


def test_comparable_periods_and_sources() -> None:
    c = account()
    assert c.post(ROOT + "/archive").is_success
    data = c.get(ROOT).json()
    groups = [
        g
        for g in data["series"]
        if g["institution"] == "IMF" and g["country"] == "India"
    ]
    assert len(groups) == 3
    assert len([g for g in groups if g["delta"] is not None]) == 1
    result = send(c, "Compare India's GDP growth with major economies")["trace"][
        "steps"
    ][0]["result"]
    assert "United States" in result["summary"] and "Japan" in result["summary"]
    assert c.post(ROOT + "/practice", json={"mode": "MCQ", "count": 20}).is_success
    assert len(c.get(ROOT).json()["exercises"]) == 20


def test_deadline_and_cross_check() -> None:
    c = account()
    today = c.get(ROOT).json()["today"]
    assert c.post(
        ROOT + "/imports",
        json=[
            {**ITEM, "deadline": today, "source_class": "Secondary", "points": [POINT]},
            {
                **ITEM,
                "url": "https://example.org/d",
                "identifier": "secondary",
                "source_class": "Primary",
                "points": [{**POINT, "value": "6"}],
            },
        ],
    ).is_success
    alerts = c.get(ROOT).json()["alerts"]
    assert len(alerts) == 1 and alerts[0]["reason"].startswith("Deadline")
    assert c.post(ROOT + "/reports", json={"end": ITEM["published"]}).is_success
    report = c.get(ROOT).json()["reports"][0]["body"]
    assert "Primary · [" in report and "Secondary · [" in report and "differs" in report
    assert c.post(ROOT + "/reports", json={"topic": "Invalid"}).status_code == 422


def test_sunday_month_end(monkeypatch: pytest.MonkeyPatch) -> None:
    c = account()
    assert c.post(
        ROOT + "/imports", json=[{**ITEM, "published": "2025-11-30"}]
    ).is_success
    monkeypatch.setattr(service, "now", lambda: datetime(2025, 11, 30, 3, tzinfo=UTC))
    assert c.put(
        ROOT + "/preferences",
        json={"reports": ["daily", "weekly", "monthly"], "at": "07:00"},
    ).is_success
    service.tick()
    service.tick()
    rows = c.get(ROOT).json()["reports"]
    assert len(rows) == 3 and all("2025-11-30" in r["title"] for r in rows)
    assert c.put(ROOT + "/preferences", json={}).is_success
    assert c.get(ROOT).json()["next_run"] is None
