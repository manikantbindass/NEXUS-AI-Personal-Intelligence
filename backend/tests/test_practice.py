import sys
from datetime import date, timedelta
from pathlib import Path
from typing import Any
from uuid import UUID

import pytest
from sqlalchemy import text
from sqlalchemy.orm import Session

from app import database
from tests.conftest import browser, register

ROOT = "/v1/dashboard/tests"
QUESTION = {
    "kind": "MCQ",
    "topic": "Motion",
    "prompt": "Which is a force unit?",
    "options": ["J", "N", "A", "V"],
    "key": "B",
    "why": "Force is measured in newtons.",
}
PAPER = {
    "label": "Mini test",
    "questions": [
        QUESTION,
        {
            **QUESTION,
            "kind": "Numerical",
            "options": [],
            "key": "3",
            "prompt": "Add 1 and 2.",
        },
        {**QUESTION, "kind": "Short", "options": [], "key": "Explain using a diagram."},
    ],
}


def test_private_snapshot_and_score() -> None:
    a, b = browser(), browser()
    assert a.get("/v1/dashboard").status_code == 401
    register(a)
    register(b)
    day = a.get("/v1/dashboard").json()["today"]
    data: dict[str, Any] = {
        "day": day,
        "at": "08:15",
        "minutes": 10,
        "exam": "Physics",
        "paper": PAPER,
    }
    assert a.post(ROOT, json={**data, "at": "25:60"}).status_code == 422
    booked = a.post(ROOT, json=data)
    assert booked.status_code == 201
    assert "newtons" not in a.get("/v1/dashboard").text
    assert a.post(ROOT, json=data).status_code == 409
    assert b.post(ROOT, json=data).status_code == 201
    plan = {
        "exam": "Physics",
        "minutes": 25,
        "sessions": [{"day": day, "title": "Revision", "kind": "Revision"}],
    }
    # A test can coexist with the roadmap, irrespective of which is saved first.
    assert a.post("/v1/dashboard/exam-plans", json=plan).status_code == 201
    assert a.post("/v1/dashboard/exam-plans", json=plan).status_code == 409
    item = booked.json()["id"]
    owner = UUID(a.get("/v1/profile").json()["id"])
    with Session(database.engine) as db:
        database.set_owner(db, owner)
        raw = db.scalar(
            text("select exam_paper from study_entries where id=:i"), {"i": item}
        )
        assert raw and b"newtons" not in bytes(raw)
    url = ROOT + "/" + item
    answers = {"answers": ["B", "3.0", "Notes"]}
    assert b.get(url).status_code == 404
    assert b.post(url + "/submit", json=answers).status_code == 404
    assert a.post(url + "/submit", json={"answers": []}).status_code == 422
    assert a.get(url).json()["paper"] == PAPER
    result = a.post(url + "/submit", json=answers)
    assert result.status_code == 200
    assert result.json()["correct"] == result.json()["questions"] == 2
    assert a.get(url).json()["answers"] == answers["answers"]
    assert a.post(url + "/submit", json=answers).status_code == 409
    assert (
        a.put(
            "/v1/dashboard/study/" + item,
            json={
                "subject": "abc",
                "title": "abc",
                "kind": "Study",
                "minutes": 20,
                "day": day,
            },
        ).status_code
        == 409
    )
    future = a.post(
        ROOT, json={**data, "day": str(date.fromisoformat(day) + timedelta(days=2))}
    ).json()
    assert (
        a.post(ROOT + "/" + future["id"] + "/submit", json=answers).status_code == 422
    )


def test_extract_and_pdf(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    # Simulate a hosting wrapper which cannot be imported in a subprocess.
    wrapper = tmp_path / "host_wrapper.py"
    wrapper.write_text("raise RuntimeError('Do not replay the server entry point')")
    monkeypatch.setattr(sys.modules["__main__"], "__file__", str(wrapper))
    monkeypatch.chdir(tmp_path)
    client = browser()
    register(client)
    pdf = client.post(
        ROOT + "/pdf", json={"exam": "Physics", "paper": PAPER, "solutions": True}
    )
    assert pdf.status_code == 200 and pdf.content.startswith(b"%PDF-")
    headers = {"X-Filename": "notes.pdf", "Content-Type": "application/pdf"}
    parsed = client.post(ROOT + "/material", headers=headers, content=pdf.content)
    assert "newtons" in parsed.json()["text"]
    note = "A newton measures force. Study notes · गणित"
    plain = client.post(
        ROOT + "/material",
        headers={"X-Filename": "notes.txt", "Content-Type": "text/plain"},
        content=note.encode(),
    )
    assert plain.json() == {"text": note}
    blank = client.post(ROOT + "/pdf", json={"exam": "Physics", "paper": PAPER})
    text_only = client.post(ROOT + "/material", headers=headers, content=blank.content)
    assert "Which is a force unit?" in text_only.json()["text"]
    assert "newtons" not in text_only.json()["text"]
    assert (
        client.post(ROOT + "/material", headers=headers, content=b"invalid").status_code
        == 422
    )
    assert (
        client.post(
            ROOT + "/material", headers=headers, content=b"x" * (3 * 1024 * 1024 + 1)
        ).status_code
        == 413
    )
    assert client.get("/v1/dashboard").json()["study"] == []


def test_mixed_scoring_and_invalid_paper() -> None:
    client = browser()
    register(client)
    multiple = {**QUESTION, "kind": "Multiple", "key": "BD"}
    data = {
        "day": client.get("/v1/dashboard").json()["today"],
        "at": "12:00",
        "minutes": 15,
        "exam": "Mixed",
        "paper": {**PAPER, "questions": [multiple, *PAPER["questions"]]},
    }
    assert (
        client.post(
            ROOT + "/pdf",
            json={
                "exam": "Mixed",
                "paper": {**PAPER, "questions": [{**multiple, "key": "AA"}]},
            },
        ).status_code
        == 422
    )
    item = client.post(ROOT, json=data).json()["id"]
    result = client.post(
        ROOT + "/" + item + "/submit", json={"answers": ["B", "", "3.00", "response"]}
    ).json()
    assert (result["questions"], result["correct"]) == (3, 1)
    assert client.delete("/v1/dashboard/study/" + item).status_code == 204
    assert client.get(ROOT + "/" + item).status_code == 404
