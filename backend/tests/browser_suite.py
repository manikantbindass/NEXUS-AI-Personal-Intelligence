"""Run Playwright in an isolated PostgreSQL schema, leaving development records intact."""

import os
import shutil
import subprocess
from itertools import product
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
        # Give each batch a fresh API process so quick runs on loopback stay
        # within the real per-IP budget. New specs run in the catch-all batch.
        groups = ("rbi|knowledge|workflows|workspace", "center|exams|research")
        batches = [("--grep", rf"({group})\.spec\.ts") for group in groups] + [
            ("--grep-invert", rf"({'|'.join(groups)})\.spec\.ts")
        ]
        for project, (flag, pattern) in product(("desktop", "phone"), batches):
            status = subprocess.call(
                [
                    node,
                    "node_modules/@playwright/test/cli.js",
                    "test",
                    f"--project={project}",
                    flag,
                    pattern,
                ],
                cwd=Path(__file__).resolve().parents[2] / "frontend",
                env={**os.environ, "PGOPTIONS": f"-csearch_path={schema}"},
            )
            if status:
                return status
        return 0
    finally:
        with engine.begin() as conn:
            conn.execute(DropSchema(schema, cascade=True))


if __name__ == "__main__":
    raise SystemExit(main())
