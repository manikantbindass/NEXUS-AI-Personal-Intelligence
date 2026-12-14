from collections.abc import Iterator
from secrets import token_urlsafe
from uuid import uuid4

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.schema import CreateSchema, DropSchema

from app import database, guards
from app.config import DATABASE
from app.main import app
from app.models import Base


@pytest.fixture(scope="session", autouse=True)
def isolated() -> Iterator[None]:
    # No downgrade or test writes in the caller's existing schema.
    schema = "test_" + uuid4().hex
    original = database.engine
    with original.begin() as conn:
        conn.execute(CreateSchema(schema))
    test_engine = create_engine(
        DATABASE,
        connect_args={"options": f"-csearch_path={schema}"},
        hide_parameters=True,
    )
    database.engine = test_engine
    try:
        with test_engine.begin() as conn:
            assert conn.scalar(text("select current_schema()")) == schema
            assert not conn.scalar(
                text(
                    "select rolsuper or rolbypassrls from pg_roles where rolname=current_user"
                )
            )
            cfg = Config("alembic.ini")
            cfg.attributes["connection"] = conn
            command.upgrade(cfg, "head")
            command.downgrade(cfg, "base")
            assert not set(inspect(conn).get_table_names()).intersection(
                Base.metadata.tables
            )
            command.upgrade(cfg, "head")
            command.check(cfg)
        yield
    finally:
        database.engine = original
        test_engine.dispose()
        with original.begin() as conn:
            conn.execute(DropSchema(schema, cascade=True))


@pytest.fixture(autouse=True)
def reset_limits() -> None:
    guards.windows.clear()


def register(browser: TestClient) -> dict[str, str]:
    credentials = {"email": uuid4().hex + "@example.com", "password": token_urlsafe(24)}
    response = browser.post(
        "/v1/auth/register", json={**credentials, "display_name": "Reader"}
    )
    assert response.status_code == 201, response.text
    return credentials


def browser() -> TestClient:
    return TestClient(
        app, base_url="http://127.0.0.1", headers={"X-Nexus-Request": "1"}
    )
