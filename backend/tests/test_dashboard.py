from typing import Any
from uuid import uuid4

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import text
from sqlalchemy.schema import CreateSchema

from app import database
from tests.conftest import browser, register

ROOT = "/v1/dashboard"


def test_upgrade_preserves_existing_profile_and_task() -> None:
    # Closing the connection rolls back this entire temporary schema.
    schema = "upgrade_" + uuid4().hex
    with database.engine.connect() as conn:
        conn.execute(CreateSchema(schema))
        conn.exec_driver_sql(f"SET LOCAL search_path TO {schema}")
        cfg = Config("alembic.ini")
        cfg.attributes["connection"] = conn
        command.upgrade(cfg, "0001")
        owner = uuid4()
        conn.execute(
            text(
                "INSERT INTO users (id, email, password_hash) VALUES (:id, :email, :digest)"
            ),
            {"id": owner, "email": f"{owner}@example.org", "digest": uuid4().hex},
        )
        conn.execute(
            text("SELECT set_config('nexus.owner_id', :owner, true)"),
            {"owner": str(owner)},
        )
        conn.execute(
            text(
                "INSERT INTO user_profiles (id, owner_id, display_name, timezone) "
                "VALUES (:id, :owner, 'Reader', 'Asia/Kolkata')"
            ),
            {"id": uuid4(), "owner": owner},
        )
        conn.execute(
            text(
                "INSERT INTO tasks (id, owner_id, title, completed) "
                "VALUES (:id, :owner, 'Original', true)"
            ),
            {"id": uuid4(), "owner": owner},
        )
        command.upgrade(cfg, "head")
        assert conn.execute(
            text("SELECT display_name, timezone, preferences FROM user_profiles")
        ).one() == ("Reader", "Asia/Kolkata", {})
        assert conn.execute(
            text("SELECT title, completed, category, due_date FROM tasks")
        ).one() == ("Original", True, "Personal", None)


@pytest.mark.parametrize(
    ("section", "fields"),
    [
        (
            "jobs",
            {
                "company": "Example",
                "mode": "Remote",
                "experience": "Fresher",
                "location": "India",
                "url": "https://example.org/role",
            },
        ),
        (
            "study",
            {
                "subject": "DBMS",
                "kind": "Mock",
                "day": "2020-01-01",
                "minutes": 30,
                "completed": True,
                "questions": 20,
                "correct": 16,
            },
        ),
        (
            "sources",
            {
                "category": "Monetary policy",
                "kind": "Article",
                "source": "Test source",
                "published": "2020-01-01",
            },
        ),
        ("projects", {"progress": 45, "stack": "Python"}),
    ],
)
def test_private_dashboard_records(section: str, fields: dict[str, Any]) -> None:
    a, b = browser(), browser()
    assert a.get(ROOT).status_code == 401
    register(a)
    register(b)
    path = f"{ROOT}/{section}"
    payload = {"title": "Private record", **fields}
    created = a.post(path, json=payload)
    assert created.status_code == 200, created.text
    row = created.json()
    assert "owner_id" not in row
    assert a.get(ROOT).json()[section] == [row]
    assert b.get(ROOT).json()[section] == []
    assert a.post(path, json={**payload, "owner_id": row["id"]}).status_code == 422
    item = path + "/" + row["id"]
    assert b.put(item, json=payload).status_code == b.delete(item).status_code == 404
    assert (
        a.put(item, json={**payload, "title": "Revised"}).json()["title"] == "Revised"
    )
    assert a.delete(item).status_code == 204
    assert a.get(ROOT).json()[section] == []
    assert any(
        event["target_id"] == row["id"] for event in a.get(ROOT + "/audit").json()
    )
    assert all(
        event["target_id"] != row["id"] for event in b.get(ROOT + "/audit").json()
    )


def test_exam_plan_is_atomic_private_and_editable() -> None:
    route = ROOT + "/exam-plans"
    a, b = browser(), browser()
    slot = {"day": "2099-02-11", "title": "Polity", "kind": "Topic"}
    later = {**slot, "day": "2099-02-12", "kind": "Revision"}
    plan = {"exam": "  UPSC  CSE ", "minutes": 40, "sessions": [slot, later]}
    assert a.post(route, json=plan).status_code == 401
    register(a)
    register(b)
    invalid: dict[str, Any]
    for invalid in (
        {"exam": "   "},
        {"minutes": 0},
        {"owner_id": str(uuid4())},
        {"sessions": []},
        {"sessions": [slot] * 15},
        {"sessions": [slot, slot]},
        {"sessions": [later, slot]},
        {"sessions": [{**slot, "day": "2000-01-01"}]},
        {"sessions": [slot, {**later, "completed": True}]},
    ):
        assert a.post(route, json={**plan, **invalid}).status_code == 422
    assert a.get(ROOT).json()["study"] == []
    response = a.post(route, json=plan)
    assert response.status_code == 201
    rows = response.json()
    assert len(rows) == 2
    assert rows[0]["subject"] == "Exam · UPSC CSE"
    assert not rows[0]["completed"]
    assert b.get(ROOT).json()["study"] == []
    assert a.post(route, json=plan).status_code == 409
    overlap = [later, {**later, "day": "2099-02-13"}]
    assert a.post(route, json={**plan, "sessions": overlap}).status_code == 409
    assert len(a.get(ROOT).json()["study"]) == 2
    assert b.post(route, json=plan).status_code == 201
    item = ROOT + "/study/" + rows[0]["id"]
    update = {**slot, "subject": rows[0]["subject"], "minutes": 20}
    assert b.put(item, json=update).status_code == 404
    assert a.put(item, json=update).status_code == 200
    audited = {e["target_id"] for e in a.get(ROOT + "/audit").json()}
    assert {r["id"] for r in rows} <= audited


def test_revise_plan_checks_snapshot_owner_scores_and_conflicts() -> None:
    a, b = browser(), browser()
    register(a)
    register(b)
    path = ROOT + "/exam-plans"
    day = "2099-02-15"
    slot = {"day": day, "title": "Polity", "kind": "Topic"}
    plan: dict[str, Any] = {"exam": "CGPSC", "minutes": 30, "sessions": [slot]}
    item = a.post(path, json=plan).json()[0]
    revision = {
        "subject": item["subject"],
        "slots": [{**slot, "id": item["id"], "minutes": 30}],
    }
    updated = {**plan, "exam": "UPSC", "revision": revision}
    assert b.post(path, json=updated).status_code == 404
    assert (
        a.post(
            path,
            json={**updated, "revision": {**revision, "slots": revision["slots"] * 2}},
        ).status_code
        == 422
    )
    assert a.post(path, json={**plan, "exam": "UPSC"}).status_code == 201
    assert a.post(path, json=updated).status_code == 409
    edit = ROOT + "/study/" + item["id"]
    payload = {**slot, "minutes": 30, "subject": item["subject"]}
    updated["sessions"] = [{**slot, "day": "2099-02-16"}]
    for delta in ({"minutes": 50}, {"questions": 1}):
        assert a.put(edit, json={**payload, **delta}).status_code == 200
        assert a.post(path, json=updated).status_code == 409
    assert a.put(edit, json=payload).status_code == 200
    assert a.post(path, json=updated).status_code == 201
    assert a.post(path, json=updated).status_code == 404
    rows = a.get(ROOT).json()["study"]
    assert len(rows) == 2 and all(r["subject"] == "Exam · UPSC" for r in rows)
    assert b.get(ROOT).json()["study"] == []


def test_private_contact_is_optional_and_not_a_login_identifier() -> None:
    a, b = browser(), browser()
    path = "/v1/profile/contact"
    assert a.get(path).status_code == 401
    register(a)
    register(b)
    assert a.put(path, json={"phone": "123"}).status_code == 422
    for number in ("+12025550135", "+12025550136", ""):
        assert a.put(path, json={"phone": number}).status_code == 200
        assert a.get(path).json() == {"phone": number}
        assert b.get(path).json() == {"phone": ""}
        assert "phone" not in a.get("/v1/profile").json()
        if number:
            assert number not in a.get(ROOT + "/audit").text


def test_exam_destination_and_private_syllabus() -> None:
    a, b = browser(), browser()
    register(a)
    register(b)
    prefs = ROOT + "/preferences"
    assert a.put(prefs, json={"exam_country": "CN"}).status_code == 200
    assert a.put(prefs, json={"exam_country": "bad-code"}).status_code == 422
    assert a.put(prefs, json={"theme": "light"}).json()["exam_country"] == "CN"
    assert b.get(ROOT).json()["preferences"]["exam_country"] == "IN"
    syllabus = {
        "category": "General",
        "kind": "Personal notes",
        "title": "Entrance assessment",
        "source": "My school",
        "tags": "Exam Hub · CN",
        "notes": "数学\nEnglish",
    }
    response = a.post(ROOT + "/sources", json=syllabus)
    assert response.status_code == 200
    assert a.get(ROOT).json()["sources"][0]["notes"] == syllabus["notes"]
    assert b.get(ROOT).json()["sources"] == []
    assert (
        b.put(ROOT + "/sources/" + response.json()["id"], json=syllabus).status_code
        == 404
    )


def test_preferences_task_deadline_and_input_checks() -> None:
    a, b = browser(), browser()
    register(a)
    register(b)
    assert (
        a.put(ROOT + "/preferences", json={"theme": "light", "passages": 2}).status_code
        == 200
    )
    assert a.get(ROOT).json()["preferences"]["passages"] == 2
    assert b.get(ROOT).json()["preferences"]["theme"] == "dark"
    assert a.put(ROOT + "/preferences", json={"passages": 8}).status_code == 422
    assert (
        a.post(
            ROOT + "/study",
            json={
                "title": "Test",
                "kind": "Mock",
                "subject": "DBMS",
                "day": "2020-01-01",
                "questions": 1,
                "correct": 2,
                "minutes": 20,
            },
        ).status_code
        == 422
    )
    assert (
        a.post(
            ROOT + "/projects",
            json={"title": "Unsafe", "url": "javascript:alert(1)", "progress": 10},
        ).status_code
        == 422
    )
    item = a.post(
        "/v1/tasks",
        json={"title": "Code", "category": "Development", "due_date": "2030-05-01"},
    ).json()
    assert a.get(ROOT).json()["tasks"][0]["due_date"] == "2030-05-01"
    assert (
        a.patch("/v1/tasks/" + item["id"], json={"due_date": None}).json()["due_date"]
        is None
    )
    assert b.get(ROOT).json()["tasks"] == []
