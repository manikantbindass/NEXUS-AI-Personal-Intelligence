"""Run Playwright in an isolated PostgreSQL schema, leaving development records intact."""

import os
import shutil
import subprocess
from pathlib import Path
from uuid import uuid4

from alembic import command
from alembic.config import Config
from sqlalchemy.schema import CreateSchema, DropSchema

from app.database import engine


def main() -> int:
    schema = "browser_" + uuid4().hex
    with engine.begin() as conn:
        conn.execute(CreateSchema(schema))
        conn.exec_driver_sql(f"SET LOCAL search_path TO {schema}")
        config = Config("alembic.ini")
        config.attributes["connection"] = conn
        command.upgrade(config, "head")
    try:
        node = shutil.which("node")
        if not node:
            raise RuntimeError("Node.js is required")
        return subprocess.call(
            [node, "node_modules/@playwright/test/cli.js", "test"],
            cwd=Path(__file__).resolve().parents[2] / "frontend",
            env={**os.environ, "PGOPTIONS": f"-csearch_path={schema}"},
        )
    finally:
        with engine.begin() as conn:
            conn.execute(DropSchema(schema, cascade=True))


if __name__ == "__main__":
    raise SystemExit(main())
