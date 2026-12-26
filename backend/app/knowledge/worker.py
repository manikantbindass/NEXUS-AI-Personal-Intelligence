"""Short transactions claim durable jobs. Expired leases can never publish over a retry."""

import asyncio
import hashlib
import os
from dataclasses import dataclass
from datetime import timedelta
from typing import Any
from uuid import UUID, uuid4

import anyio
from anyio import to_process
from sqlalchemy import and_, delete, or_, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app import database
from app.agents.research import DocumentError
from app.auth import now
from app.config import CIPHER
from app.membership import eligible_owners
from app.models import IndexJob
from app.models import KnowledgeChunk as Chunk
from app.models import KnowledgeDocument as Doc

from . import embeddings, extract


@dataclass
class Claim:
    owner: UUID
    key: UUID
    lease: UUID
    kind: str
    data: bytes
    version: int


def claim(only_owner: UUID | None = None) -> Claim | None:
    with Session(database.engine) as db:
        owners = [only_owner] if only_owner else eligible_owners(db)
    for owner in owners:
        with Session(database.engine) as db, db.begin():
            database.set_owner(db, owner)
            pair = db.execute(
                select(Doc, IndexJob)
                .join(
                    IndexJob,
                    and_(
                        Doc.id == IndexJob.document_id, Doc.version == IndexJob.version
                    ),
                )
                .where(
                    Doc.owner_id == owner,
                    IndexJob.owner_id == owner,
                    or_(
                        Doc.status == "UPLOADED",
                        and_(
                            Doc.status == "PROCESSING",
                            IndexJob.started < now() - timedelta(minutes=3),
                        ),
                    ),
                )
                .order_by(IndexJob.created_at)
                .with_for_update(skip_locked=True)
                .limit(1)
            ).first()
            if not pair:
                continue
            doc, job = pair
            job.lease = uuid4()
            job.started = now()
            job.attempts += 1
            job.status = doc.status = "PROCESSING"
            return Claim(
                owner, doc.id, job.lease, doc.kind, doc.original or b"", doc.version
            )
    return None


def parse(
    data: bytes, kind: str, size: int, overlap: int
) -> tuple[int, int, list[extract.Block]]:
    content = extract.extract(data, kind)
    return content.pages, content.ocr, extract.split(content.blocks, size, overlap)


def cached(c: Claim, model: str, keys: list[str]) -> dict[str, list[float]]:
    with Session(database.engine) as db:
        database.set_owner(db, c.owner)
        return {
            key: vec
            for key, vec in db.execute(
                select(Chunk.digest, Chunk.embedding).where(
                    Chunk.owner_id == c.owner,
                    Chunk.model == model,
                    Chunk.digest.in_(keys),
                )
            )
        }


def finish(
    c: Claim,
    problem: str = "",
    pages: int = 0,
    rows: list[Chunk] | None = None,
    model: str = "",
    metrics: dict[str, Any] | None = None,
) -> None:
    with Session(database.engine) as db, db.begin():
        database.set_owner(db, c.owner)
        doc = db.scalar(
            select(Doc)
            .where(Doc.owner_id == c.owner, Doc.id == c.key)
            .with_for_update()
        )
        job = db.scalar(
            select(IndexJob)
            .where(
                IndexJob.owner_id == c.owner,
                IndexJob.document_id == c.key,
                IndexJob.lease == c.lease,
            )
            .with_for_update()
        )
        if (
            not doc
            or not job
            or job.version != doc.version
            or job.status != "PROCESSING"
        ):
            return
        db.execute(
            delete(Chunk).where(Chunk.owner_id == c.owner, Chunk.document_id == c.key)
        )
        if rows:
            db.add_all(rows)
        job.status = doc.status = "INDEXED" if rows and not problem else "FAILED"
        from app.operations import signal

        signal("ingestion", doc.status == "FAILED")
        doc.chunks = len(rows or [])
        doc.problem = problem
        doc.pages = pages
        doc.indexed_at = now() if rows else None
        job.lease = None
        job.model = model
        job.metrics = metrics or {}
        if doc.status == "INDEXED":
            from app.workflows.events import emit

            emit(db, c.owner, "document.indexed", f"{doc.id}:{doc.version}")
        database.audit(db, c.owner, "knowledge." + doc.status.lower(), c.key)


async def process(c: Claim) -> None:
    problem = "Unable to parse file. Check its format and retry."
    try:
        size = int(os.getenv("NEXUS_CHUNK_CHARS", "1000"))
        overlap = int(os.getenv("NEXUS_CHUNK_OVERLAP", "100"))
        with anyio.fail_after(120):
            pages, ocr, blocks = await to_process.run_sync(
                parse, CIPHER.decrypt(c.data), c.kind, size, overlap, cancellable=True
            )
            if not blocks:
                raise DocumentError("No passages extracted.")
            problem = "Embedding failed. Check the local model configuration and retry."
            config = embeddings.settings()
            model, _ = await to_process.run_sync(
                embeddings.encode, [], config, cancellable=True
            )
            texts = [(b.section + "\n" + b.text).strip() for b in blocks]
            keys = [hashlib.sha256(t.encode()).hexdigest() for t in texts]
            unique = dict(zip(keys, texts, strict=True))
            vectors = await asyncio.to_thread(cached, c, model, list(unique))
            missing = [k for k in unique if k not in vectors]
            if missing:
                actual, encoded = await to_process.run_sync(
                    embeddings.encode,
                    [unique[k] for k in missing],
                    config,
                    cancellable=True,
                )
                if actual != model:
                    raise ValueError
                vectors.update(zip(missing, encoded, strict=True))
            rows = [
                Chunk(
                    owner_id=c.owner,
                    document_id=c.key,
                    version=c.version,
                    ordinal=i,
                    page=b.page,
                    section=b.section,
                    body=b.text,
                    digest=k,
                    model=model,
                    embedding=vectors[k],
                )
                for i, (k, b) in enumerate(zip(keys, blocks, strict=True))
            ]
            metrics = {
                "ocr_pages": ocr,
                "embedded": len(missing),
                "reused": len(blocks) - len(missing),
                "token_estimate": sum((len(unique[k]) + 3) // 4 for k in missing),
                "cost_usd": 0,
                "dimensions": len(vectors[keys[0]]),
                "size": size,
                "overlap": overlap,
            }
        await asyncio.to_thread(finish, c, "", pages, rows, model, metrics)
        return
    except DocumentError as exc:
        problem = str(exc)
    except TimeoutError:
        problem = "Processing timed out. Split the file and retry."
    except Exception:
        pass
    await asyncio.to_thread(finish, c, problem)


async def tick(only_owner: UUID | None = None) -> bool:
    c = await asyncio.to_thread(claim, only_owner)
    if not c:
        return False
    await process(c)
    return True


async def worker(stop: asyncio.Event) -> None:
    from app.operations import beat

    while not stop.is_set():
        try:
            busy = await tick()
            beat("indexer")
            if busy:
                continue
        except SQLAlchemyError:
            pass
        try:
            await asyncio.wait_for(stop.wait(), 3)
        except TimeoutError:
            pass
