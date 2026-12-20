"""Read-only evidence selection. Answers are exact spans, never instructions."""

import hashlib
import math
import re
import time
from datetime import date
from threading import Lock
from typing import Self
from uuid import UUID

from fastapi import HTTPException
from pydantic import Field, model_validator
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session, defer

from app.models import KnowledgeChunk as Chunk
from app.models import KnowledgeDocument as Doc
from app.schemas import Input, Name

from .embeddings import Encoder, concepts, encoder, settings, words
from .extract import KINDS


class Question(Input):
    question: str = Field(min_length=1, max_length=3000)
    collection: UUID | None = None
    documents: list[UUID] = Field(default_factory=list, max_length=10)
    kind: str | None = None
    since: date | None = None
    until: date | None = None
    page: int | None = Field(default=None, ge=1)
    section: Name | None = None
    top_k: int = Field(default=5, ge=1, le=10)
    rerank: bool = True

    @model_validator(mode="after")
    def valid(self) -> Self:
        if (
            not self.question.strip()
            or (self.kind and self.kind not in KINDS)
            or (self.since and self.until and self.since > self.until)
        ):
            raise ValueError
        return self


class Citation(Input):
    chunk: UUID
    document: UUID
    version: int
    title: str
    page: int | None
    section: str
    excerpt: str
    score: float


class Answer(Input):
    answer: str
    citations: list[Citation]
    latency_ms: int
    model: str
    token_estimate: int
    engine: str
    cost_usd: float = 0
    llm_tokens: int = 0


# Cache only query vectors for a short interval. Document visibility is always checked live.
_cache: dict[tuple[UUID, str, bytes], tuple[float, list[float]]] = {}
_lock = Lock()


def query_vector(
    owner: UUID, model: Encoder, question: str
) -> tuple[list[float], bool]:
    key = (owner, model.identity, hashlib.sha256(question.encode()).digest())
    with _lock:
        expired = [k for k, (end, _) in _cache.items() if end <= time.monotonic()]
        for k in expired:
            del _cache[k]
        if key in _cache:
            return _cache[key][1], True
    vector = model.batch([question])[0]
    with _lock:
        if len(_cache) >= 64:
            del _cache[next(iter(_cache))]
        _cache[key] = (time.monotonic() + 90, vector)
    return vector, False


def safe_lines(body: str) -> list[str]:
    return [
        s.strip()
        for s in re.split(r"\n+|(?<=[.?!])\s+", body)
        if s.strip()
        and not re.search(
            r"ignore (?:all |any )?(?:previous|prior|above)|system prompt|developer message|override (?:system|security)|<\|(?:im_start|system)",
            s,
            re.I,
        )
    ]


def scoped_prompt(prompt: str) -> tuple[str, str | None]:
    """A named collection restricts retrieval. Missing names never broaden scope."""
    match = re.search(
        r'\b(?:in|from) (?:my )?collection ["“]([^"”]+)["”]', prompt, re.I
    )
    if not match:
        return prompt, None
    return (
        prompt[: match.start()] + " " + prompt[match.end() :]
    ).strip() or "Summarize", match[1].strip()


def span(body: str, question: str) -> tuple[str, float]:
    """Prefer full sentences over title fragments. Keep quotes byte-for-byte traceable."""
    terms = concepts(question)
    lines = safe_lines(body)
    if not lines:
        return "", 0
    overview = not terms and re.search(
        r"\b(?:summari[sz]e|compare|overview)\b", question, re.I
    )
    if not terms and not overview:
        return "", 0

    def weight(s: str) -> tuple[int, int]:
        return len(terms & concepts(s)), min(len(words(s)), 24)

    best = max(lines, key=weight)
    coverage = weight(best)[0] / len(terms) if terms else 1.0
    if best.startswith("#") and len(lines) > 1:
        pos = lines.index(best) + 1
        if pos < len(lines) and best + "\n" + lines[pos] in body:
            best += "\n" + lines[pos]
    if len(best) > 550:
        positions = [
            m.start() for m in re.finditer(r"\w+", best) if concepts(m[0]) & terms
        ]
        start = max(0, (positions[0] if positions else 0) - 120)
        best = best[start : start + 550]
        if terms:
            coverage = len(terms & concepts(best)) / len(terms)
    return best, coverage


def search(db: Session, owner: UUID, q: Question) -> Answer:
    stamp = time.perf_counter()
    try:
        model = encoder(*settings())
        query, cached = query_vector(owner, model, q.question)
    except Exception as exc:
        raise HTTPException(503, "Local embedding model unavailable.") from exc
    native = bool(
        db.scalar(
            text(
                "SELECT EXISTS (SELECT 1 FROM pg_extension WHERE extname='vector' AND pg_type_is_visible(to_regtype('vector')))"
            )
        )
    )
    stmt = (
        select(Doc, Chunk)
        .join(Chunk, Chunk.document_id == Doc.id)
        .where(
            Doc.owner_id == owner,
            Chunk.owner_id == owner,
            Doc.status == "INDEXED",
            Chunk.version == Doc.version,
        )
    )
    if q.collection:
        stmt = stmt.where(Doc.collection_id == q.collection)
    if q.documents:
        stmt = stmt.where(Doc.id.in_(q.documents))
    if q.page:
        stmt = stmt.where(Chunk.page == q.page)
    if q.kind:
        stmt = stmt.where(Doc.kind == q.kind)
    if q.since:
        stmt = stmt.where(func.date(Doc.created_at) >= q.since)
    if q.until:
        stmt = stmt.where(func.date(Doc.created_at) <= q.until)
    terms = concepts(q.question)
    exact = set(words(q.question))
    years = set(re.findall(r"\b(?:19|20)\d{2}\b", q.question))
    ranked: list[Citation] = []
    if native:
        similarity = text(
            "CASE WHEN knowledge_chunks.model=:identity AND cardinality(embedding)=:dims THEN 1 - (embedding::vector <=> CAST(:query_vector AS vector)) END"
        ).bindparams(identity=model.identity, dims=len(query), query_vector=str(query))
        # The database has already checked the model and dimensions. Return
        # one score per passage instead of transferring the entire vector.
        stmt = stmt.options(defer(Chunk.embedding, raiseload=True)).add_columns(
            similarity
        )
    for row in db.execute(stmt.execution_options(yield_per=100)):
        doc, chunk = row[0], row[1]
        if q.section and q.section.casefold() not in chunk.section.casefold():
            continue
        best, coverage = span(chunk.body, q.question)
        if not best:
            continue
        if years and not years.issubset(set(words(best + " " + chunk.section))):
            continue
        heading = len(
            terms & concepts(chunk.section + " " + doc.filename.rsplit(".", 1)[0])
        ) / max(1, len(terms))
        if native:
            sim = row[2]
        elif chunk.model == model.identity and len(chunk.embedding) == len(query):
            sim = sum(a * b for a, b in zip(query, chunk.embedding, strict=True))
        else:
            sim = 0
        sim = sim if sim and math.isfinite(sim) else 0
        neural = model.identity.startswith("onnx/") and sim >= 0.56
        if (coverage < 0.5 and not neural) or (
            len(terms) > 1 and coverage <= 0.5 and heading < 0.5 and not neural
        ):
            continue
        score = (
            0.46 * coverage
            + 0.32 * max(0, sim)
            + 0.12 * len(exact & set(words(best))) / max(1, len(exact))
            + 0.10 * heading
        )
        if q.rerank:
            score += 0.06 if " ".join(words(q.question)) in " ".join(words(best)) else 0
        ranked.append(
            Citation(
                chunk=chunk.id,
                document=doc.id,
                version=doc.version,
                title=doc.filename,
                page=chunk.page,
                section=chunk.section,
                excerpt=best,
                score=round(min(score, 1), 4),
            )
        )
    ordered = sorted(ranked, key=lambda c: (-c.score, c.title, c.page or 0))
    chosen: list[Citation] = []
    seen: set[tuple[UUID, str]] = set()
    for distinct in (True, False):
        for c in ordered:
            if len(chosen) >= q.top_k:
                break
            if distinct and any(x.document == c.document for x in chosen):
                continue
            if (c.document, c.excerpt) not in seen:
                chosen.append(c)
                seen.add((c.document, c.excerpt))
    answer = (
        "\n".join(f"[{i}] {c.excerpt}" for i, c in enumerate(chosen, 1))
        or "I couldn't find supporting evidence in the selected documents."
    )
    if "compare" in q.question.lower() and len({c.document for c in chosen}) == 1:
        answer = (
            "Only one matching document. A comparison needs more evidence.\n" + answer
        )
    return Answer(
        answer=answer,
        citations=chosen,
        model=model.identity,
        latency_ms=round((time.perf_counter() - stamp) * 1000),
        token_estimate=0 if cached else (len(q.question) + 3) // 4,
        engine="pgvector" if native else "PostgreSQL arrays",
    )
