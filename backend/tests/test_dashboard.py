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
