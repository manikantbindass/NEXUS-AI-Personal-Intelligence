"""Authenticated knowledge catalog. Upload bytes are never served as active content."""

import hashlib
import re
from typing import Annotated, Any
from urllib.parse import unquote
from uuid import UUID, uuid4

from fastapi import APIRouter, Header, HTTPException, Query, Request
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app.agents.research import DocumentError
from app.auth import Active
from app.config import CIPHER, LIBRARY_MB
from app.database import DB, audit
from app.models import IndexJob, UserProfile
from app.models import KnowledgeChunk as Chunk
from app.models import KnowledgeCollection as Collection
from app.models import KnowledgeDocument as Doc
from app.models import KnowledgeUsage as Usage
from app.schemas import Input, Name

from .extract import KINDS, MAX_BYTES, signature
from .retrieval import Answer, Question, search

router = APIRouter(prefix="/v1/knowledge", tags=["Knowledge"])
Json = dict[str, Any]
Offset = Annotated[int, Query(ge=0)]
Limit = Annotated[int, Query(ge=1, le=50)]


class Group(Input):
    name: Name


class Assignment(Input):
    collection: UUID | None


def owned(db: Session, owner: UUID, key: UUID, lock: bool = False) -> Doc:
    q = select(Doc).where(Doc.owner_id == owner, Doc.id == key)
    doc = db.scalar(q.with_for_update() if lock else q)
    if not doc:
        raise HTTPException(404, "Document unavailable.")
    return doc


def group(db: Session, owner: UUID, key: UUID) -> Collection:
    row = db.scalar(
        select(Collection).where(Collection.owner_id == owner, Collection.id == key)
    )
    if not row:
        raise HTTPException(404, "Collection unavailable.")
    return row


def save(db: Session, owner: UUID, event: str, key: UUID) -> None:
    try:
        audit(db, owner, "knowledge." + event, key)
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            409, "Document or collection already exists. Refresh and try again."
        ) from exc


def summary(d: Doc) -> Json:
    return dict(
        id=d.id,
        title=d.filename,
        kind=d.kind,
        collection=d.collection_id,
        size=d.size,
        status=d.status,
        problem=d.problem,
        version=d.version,
        pages=d.pages,
        chunks=d.chunks,
        indexed_at=d.indexed_at,
        created=d.created_at,
    )


@router.get("")
def library(
    db: DB,
    active: Active,
    offset: Offset = 0,
    limit: Limit = 15,
    collection: UUID | None = None,
    kind: str = "",
    q: str = "",
    status: str = "",
) -> Json:
    owner = active.owner_id
    stmt = select(Doc).where(Doc.owner_id == owner)
    if collection:
        stmt = stmt.where(Doc.collection_id == collection)
    if kind:
        stmt = stmt.where(Doc.kind == kind)
    if q:
        stmt = stmt.where(Doc.filename.icontains(q, autoescape=True))
    if status:
        stmt = stmt.where(Doc.status == status)
    counts = {
        k: n
        for k, n in db.execute(
            select(Doc.status, func.count())
            .where(Doc.owner_id == owner)
            .group_by(Doc.status)
        )
    }
    groups = [
        dict(id=c.id, name=c.name)
        for c in db.scalars(
            select(Collection)
            .where(Collection.owner_id == owner)
            .order_by(Collection.name)
        )
    ]
    usage = db.scalar(select(Usage).where(Usage.owner_id == owner))
    return dict(
        collections=groups,
        counts=counts,
        bytes=db.scalar(select(func.sum(Doc.size)).where(Doc.owner_id == owner)) or 0,
        total=sum(counts.values()),
        matching=db.scalar(select(func.count()).select_from(stmt.subquery())),
        kinds=KINDS,
        documents=[
            summary(d)
            for d in db.scalars(
                stmt.order_by(Doc.created_at.desc(), Doc.id).offset(offset).limit(limit)
            )
        ],
        usage=dict(
            searches=usage.requests,
            tokens=usage.token_estimate,
            ms=usage.latency_ms,
            cost_usd=0,
        )
        if usage
        else None,
    )


@router.post("/collections", status_code=201)
def create_collection(data: Group, db: DB, active: Active) -> Json:
    c = Collection(owner_id=active.owner_id, name=data.name)

    c.id = uuid4()
    db.add(c)
    save(db, active.owner_id, "collection.created", c.id)
    return {"id": c.id}


@router.patch("/collections/{key}")
def rename(key: UUID, data: Group, db: DB, active: Active) -> Json:
    c = group(db, active.owner_id, key)
    c.name = data.name
    save(db, active.owner_id, "collection.renamed", key)
    return {"id": key}


@router.patch("/documents/{key}")
def move(key: UUID, data: Assignment, db: DB, active: Active) -> Json:
    d = owned(db, active.owner_id, key, True)
    if data.collection:
        group(db, active.owner_id, data.collection)
    d.collection_id = data.collection
    save(db, active.owner_id, "moved", key)
    return summary(d)


def enqueue(
    db: Session,
    owner: UUID,
    name: str,
    kind: str,
    content: bytes,
    collection: UUID | None,
    replace: UUID | None,
) -> Json:

    digest = hashlib.sha256(content).hexdigest()
    db.scalars(
        select(UserProfile.id).where(UserProfile.owner_id == owner).with_for_update()
    ).one()
    doc = owned(db, owner, replace, True) if replace else None
    used = db.scalar(select(func.sum(Doc.size)).where(Doc.owner_id == owner)) or 0
    if used - (doc.size if doc else 0) + len(content) > LIBRARY_MB * 1024 * 1024:
        raise HTTPException(
            413,
            "Knowledge storage limit reached. Remove unused files or contact the operator.",
        )
    if doc and doc.status in ("UPLOADED", "PROCESSING"):
        raise HTTPException(409, "Wait for indexing to finish.")
    if db.scalar(select(Doc.id).where(Doc.owner_id == owner, Doc.sha256 == digest)):
        raise HTTPException(
            409, "This file is already stored. Use Re-index to process it again."
        )
    if collection:
        group(db, owner, collection)
    if not doc:
        doc = Doc(id=uuid4(), owner_id=owner, version=0, collection_id=collection)
        db.add(doc)
    # Old chunks are hidden by version and state until the worker replaces them.
    doc.original = CIPHER.encrypt(content)
    doc.version += 1
    doc.filename = name
    doc.kind = kind
    doc.sha256 = digest
    doc.size = len(content)
    doc.pages = doc.chunks = 0
    doc.status = "UPLOADED"
    doc.problem = ""
    doc.indexed_at = None
    try:
        db.flush()
    except IntegrityError as exc:
        raise HTTPException(409, "Duplicate upload.") from exc
    db.add(
        IndexJob(
            document_id=doc.id,
            owner_id=owner,
            version=doc.version,
            digest=digest,
            filename=name,
            status=doc.status,
        )
    )
    from app.workflows.events import emit

    emit(db, owner, "document.uploaded", f"{doc.id}:{doc.version}")
    save(db, owner, "updated" if replace else "uploaded", doc.id)
    return summary(doc)


@router.post(
    "/documents",
    status_code=202,
    openapi_extra={
        "requestBody": {
            "required": True,
            "content": {
                "application/octet-stream": {
                    "schema": {"type": "string", "format": "binary"}
                }
            },
        }
    },
)
async def upload(
    request: Request,
    db: DB,
    active: Active,
    x_filename: Annotated[str, Header()],
    collection: UUID | None = None,
    replace: UUID | None = None,
) -> Json:
    name = unquote(x_filename).strip()
    kind = name.rsplit(".", 1)[-1].lower()
    if (
        "." not in name
        or kind not in KINDS
        or len(name) > 255
        or re.search(r"[\\/:<>|\x00-\x1f\u202a-\u202e]", name)
        or request.headers.get("content-type") != "application/octet-stream"
    ):
        raise HTTPException(415, "Choose a supported file and a plain filename.")
    if replace and collection:
        raise HTTPException(422, "Move a document separately.")
    raw = bytearray()
    async for part in request.stream():
        if len(raw) + len(part) > MAX_BYTES:
            raise HTTPException(413, "Choose a file up to 5 MiB.")
        raw.extend(part)
    try:
        signature(kind, bytes(raw))
    except DocumentError as exc:
        raise HTTPException(415, str(exc)) from exc
    return await run_in_threadpool(
        enqueue, db, active.owner_id, name, kind, bytes(raw), collection, replace
    )


@router.post("/documents/{key}/reindex", status_code=202)
def reindex(key: UUID, db: DB, active: Active) -> Json:
    owner = active.owner_id
    d = owned(db, owner, key, True)
    job = db.scalar(
        select(IndexJob).where(
            IndexJob.owner_id == owner,
            IndexJob.document_id == key,
            IndexJob.version == d.version,
        )
    )
    if not job or d.status in ("UPLOADED", "PROCESSING"):
        raise HTTPException(409, "Already queued or missing source. Check the version.")
    d.status = job.status = "UPLOADED"
    d.problem = ""
    d.indexed_at = None
    d.chunks = 0
    save(db, owner, "requeued", key)
    return summary(d)


@router.delete("/documents/{key}", status_code=204)
def remove(key: UUID, db: DB, active: Active) -> None:
    db.delete(owned(db, active.owner_id, key, True))
    save(db, active.owner_id, "deleted", key)


@router.get("/documents/{key}")
def preview(
    key: UUID,
    db: DB,
    active: Active,
    offset: Offset = 0,
    limit: Limit = 10,
    chunk: UUID | None = None,
) -> Json:
    owner = active.owner_id
    d = owned(db, owner, key)
    stmt = select(Chunk).where(
        Chunk.owner_id == owner, Chunk.document_id == key, Chunk.version == d.version
    )
    if chunk:
        index = db.scalar(
            stmt.with_only_columns(Chunk.ordinal).where(Chunk.id == chunk)
        )
        if index is None or d.status != "INDEXED":
            raise HTTPException(404, "Citation unavailable.")
        offset = index
    passages = (
        [
            dict(
                id=x.id, page=x.page, section=x.section, body=x.body, ordinal=x.ordinal
            )
            for x in db.scalars(
                stmt.order_by(Chunk.ordinal).offset(offset).limit(limit)
            )
        ]
        if d.status == "INDEXED"
        else []
    )
    jobs = [
        dict(
            version=j.version,
            status=j.status,
            model=j.model,
            metrics=j.metrics,
            attempts=j.attempts,
            digest=j.digest,
            created=j.created_at,
            title=j.filename,
        )
        for j in db.scalars(
            select(IndexJob)
            .where(IndexJob.owner_id == owner, IndexJob.document_id == key)
            .order_by(IndexJob.version.desc())
            .limit(25)
        )
    ]
    audit(db, owner, "previewed", key)
    db.commit()
    return dict(document=summary(d), versions=jobs, passages=passages, offset=offset)


@router.post("/ask")
def ask(q: Question, db: DB, active: Active) -> Answer:
    owner = active.owner_id
    result = search(db, owner, q)
    db.execute(
        insert(Usage)
        .values(
            owner_id=owner,
            requests=1,
            token_estimate=result.token_estimate,
            latency_ms=result.latency_ms,
        )
        .on_conflict_do_update(
            index_elements=[Usage.owner_id],
            set_={
                "requests": Usage.requests + 1,
                "token_estimate": Usage.token_estimate + result.token_estimate,
                "latency_ms": Usage.latency_ms + result.latency_ms,
            },
        )
    )
    audit(db, owner, "queried")
    db.commit()
    return result
