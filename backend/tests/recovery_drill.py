"""Opt-in local drill. Use only a fresh, disposable Compose project on port 55438."""

import asyncio
import hashlib
import json
import os
from concurrent.futures import ThreadPoolExecutor
from time import perf_counter
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app import database
from app.config import CIPHER, DATABASE
from app.knowledge import worker
from app.models import KnowledgeChunk, KnowledgeDocument
from tests.conftest import browser, register
from tests.test_knowledge import ask, paper, upload
from tests.test_workflows import R, activate, advance


def bench() -> None:
    assert (
        DATABASE.host == "127.0.0.1"
        and DATABASE.port == 55438
        and DATABASE.database == "nexus"
    )
    c = browser()
    register(c)
    uid = UUID(c.get("/v1/profile").json()["id"])
    token = c.cookies.get("nexus_session")
    assert token
    raw = paper()
    start = perf_counter()
    d = upload(c, raw, "lecture.pdf")
    for i in range(5):
        upload(
            c,
            (
                f"Lesson {i}. GATE DBMS indexing uses B trees to support ordered range queries. "
                * 90
            ).encode(),
            f"topic-{i}.txt",
        )
    for _ in range(6):
        assert asyncio.run(worker.tick())
    elapsed = perf_counter() - start
    question = "Where are backups stored?"
    result = ask(c, question)
    assert "Pune" in result["answer"] and result["engine"] == "pgvector"
    flow = activate(
        c,
        dict(
            name="Lecture review",
            steps=[
                dict(tool="research.knowledge", prompt=question),
                dict(tool="notify", after=[0]),
            ],
        ),
    )
    run = c.post(flow + "/run", json=dict(version=1, request_id=str(uid))).json()["id"]
    advance(c, 2)
    assert c.get(R + run).json()["status"] == "COMPLETED"

    def probe(path: str) -> float:
        with browser() as client:
            client.cookies.set("nexus_session", token)
            begin = perf_counter()
            if path == "search":
                assert "Pune" in ask(client, question)["answer"]
            else:
                assert client.get(path).status_code == 200
            return round(1000 * (perf_counter() - begin), 2)

    with ThreadPoolExecutor(max_workers=4) as pool:
        for path, count in (("/v1/dashboard", 40), ("search", 20)):
            begin = perf_counter()
            values = sorted(pool.map(probe, [path] * count))
            print(
                path,
                "requests",
                count,
                "p50 ms",
                values[count // 2],
                "p95 ms",
                values[int(count * 0.95) - 1],
                "req/s",
                round(count / (perf_counter() - begin), 2),
            )
    state = c.get("/v1/dashboard").json()["system"]
    print(
        "Six documents indexed in seconds",
        round(elapsed, 2),
        "chunks",
        state["chunks"],
        "embedded",
        state["embedded"],
    )
    data = dict(
        owner=str(uid),
        document=d["id"],
        digest=hashlib.sha256(raw).hexdigest(),
        chunks=state["chunks"],
        run=run,
    )
    with open("../.venv/phase12-verify/drill.json", "w") as f:
        json.dump(data, f)


def restored() -> None:
    assert (
        DATABASE.host == "127.0.0.1"
        and DATABASE.port == 55438
        and DATABASE.database == "nexus_restore"
    )
    from app.knowledge.retrieval import Question, search
    from app.models import WorkflowRun

    with open("../.venv/phase12-verify/drill.json") as f:
        data = json.load(f)
    owner = UUID(data["owner"])
    with Session(database.engine) as db, db.begin():
        database.set_owner(db, owner)
        doc = db.get(KnowledgeDocument, UUID(data["document"]))
        assert (
            doc
            and doc.original
            and hashlib.sha256(CIPHER.decrypt(doc.original)).hexdigest()
            == data["digest"]
        )
        assert len(list(db.scalars(select(KnowledgeChunk.id)))) == data["chunks"]
        answer = search(db, owner, Question(question="Where are backups stored?"))
        assert (
            "Pune" in answer.answer
            and answer.engine == "pgvector"
            and answer.citations[0].document == doc.id
        )
        row = db.get(WorkflowRun, UUID(data["run"]))
        assert row and json.loads(row.checkpoint)["steps"][0]["result"]["sources"]
        print(
            "Restored encrypted PDF, digest, chunks, pgvector search, matching citation and workflow checkpoint verified."
        )
    with Session(database.engine) as db:
        assert not db.scalar(select(KnowledgeDocument.id))


if __name__ == "__main__":
    if os.environ.get("NEXUS_DRILL") == "seed":
        bench()
    elif os.environ.get("NEXUS_DRILL") == "restore":
        restored()
    else:
        raise SystemExit("Use the guard in scripts/recovery.ps1.")
