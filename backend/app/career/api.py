import base64
import hashlib
import json
from typing import Annotated, Literal
from urllib.parse import quote, unquote
from uuid import UUID
from zoneinfo import ZoneInfo

import anyio
from anyio import to_process
from fastapi import APIRouter, Header, HTTPException, Request, Response
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app import practice_worker
from app.auth import Active, now
from app.database import DB, audit
from app.models import Bookmark, CareerEvent, Opportunity, Resume
from app.workspace import missing

from . import discovery, documents, practice, service
from .contracts import Answer, Candidate, Json, Settings, Tracking
from .matching import compatibility

router = APIRouter(prefix="/v1/career", tags=["Career"])
slots = anyio.CapacityLimiter(2)


@router.get("")
def overview(db: DB, active: Active) -> Json:
    return service.snapshot(db, service.state_for(db, active.owner_id))


@router.put("/settings")
def settings(data: Settings, db: DB, active: Active) -> Settings:
    state = service.state_for(db, active.owner_id, True)
    prior = Settings.model_validate_json(state.settings)
    state.settings = data.model_dump_json()
    if (prior.scheduled, prior.at, prior.timezone) != (
        data.scheduled,
        data.at,
        data.timezone,
    ):
        state.next_run = discovery.next_run(data)
        state.monitor = {**state.monitor, "retry": [], "failures": 0}
    if prior.boards != data.boards:
        # Keep the cooldown, but never attribute old results to a changed board.
        state.monitor = {k: v for k, v in state.monitor.items() if k == "attempted"}
    audit(db, active.owner_id, "career.settings.updated")
    db.commit()
    return data


@router.post("/discover")
def discover(db: DB, active: Active) -> Json:
    state = service.state_for(db, active.owner_id, True)
    if not Settings.model_validate_json(state.settings).boards:
        raise HTTPException(409, "Configure a public board in Settings first.")
    return discovery.run(db, state)


@router.post("/reports/{period}")
def report(period: Literal["daily", "weekly"], db: DB, active: Active) -> Json:
    state = service.state_for(db, active.owner_id, True)
    result = service.report(db, state, period)
    audit(db, active.owner_id, "career.report." + period)
    db.commit()
    return result


def resume_for(db: DB, owner: UUID, key: UUID) -> Resume:
    item = db.scalar(select(Resume).where(Resume.id == key, Resume.owner_id == owner))
    if not item:
        raise missing()
    return item


@router.post("/resumes", status_code=201)
async def upload(
    request: Request, db: DB, active: Active, x_filename: Annotated[str, Header()]
) -> Json:
    name, raw, result = await read_document(request, x_filename)
    return save_resume(name, raw, result, db, active)


async def read_document(
    request: Request, x_filename: str, *, text_only: bool = False
) -> tuple[str, bytearray, Json]:
    name = unquote(x_filename).replace("\\", "/").split("/")[-1]
    kind = name.rpartition(".")[2].lower()
    mime = {
        "pdf": "application/pdf",
        "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "txt": "text/plain",
    }
    if (
        len(name) > 180
        or "." not in name
        or any(ord(char) < 32 for char in name)
        or kind not in mime
        or request.headers.get("content-type", "").split(";")[0]
        not in (mime.get(kind), "application/octet-stream")
    ):
        raise HTTPException(415, "Choose a PDF, DOCX or UTF-8 TXT document.")
    try:
        slots.acquire_nowait()
    except anyio.WouldBlock:
        raise HTTPException(429, "Document workers are busy.") from None
    try:
        raw = bytearray()
        async for chunk in request.stream():
            raw.extend(chunk)
            if len(raw) > documents.MAX_BYTES:
                raise HTTPException(413, "Document limit is 3 MiB.")
        with anyio.fail_after(15):
            if text_only:
                text = await practice_worker.run(kind, bytes(raw))
                result: Json = {"text": text.decode("utf-8")}
            else:
                result = await to_process.run_sync(
                    documents.parse, bytes(raw), kind, cancellable=True
                )
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            422, "Invalid, locked, unsafe or unreadable document. Use selectable text."
        ) from None
    finally:
        slots.release()
    return name, raw, result


def save_resume(
    name: str, raw: bytearray, result: Json, db: DB, active: Active
) -> Json:
    owner = active.owner_id
    service.state_for(db, owner, True)
    if (
        db.scalar(
            select(func.count()).select_from(Resume).where(Resume.owner_id == owner)
        )
        or 0
    ) >= 15:
        raise HTTPException(409, "Remove an old version before uploading more.")
    row = Resume(
        owner_id=owner,
        filename=name,
        checksum=hashlib.sha256(raw).hexdigest(),
        original=base64.b64encode(raw).decode(),
        profile=json.dumps(result.pop("profile")),
        extracted=json.dumps(result),
    )
    db.add(row)
    try:
        db.flush()
    except IntegrityError:
        raise HTTPException(409, "This resume version already exists.") from None
    audit(db, owner, "career.resume.uploaded", row.id)
    db.commit()
    return {"id": row.id}


@router.get("/resumes/{key}")
def resume(key: UUID, db: DB, active: Active) -> Json:
    row = resume_for(db, active.owner_id, key)
    candidate = Candidate.model_validate_json(row.profile)
    return dict(
        id=key,
        filename=row.filename,
        profile=candidate,
        gaps=documents.gaps(candidate),
        reviewed=row.reviewed,
        **json.loads(row.extracted),
    )


@router.get("/resumes/{key}/file")
def download(key: UUID, db: DB, active: Active) -> Response:
    row = resume_for(db, active.owner_id, key)
    return Response(
        base64.b64decode(row.original),
        media_type="application/octet-stream",
        headers={
            "Content-Disposition": "attachment; filename*=UTF-8''" + quote(row.filename)
        },
    )


@router.put("/resumes/{key}")
def correct(key: UUID, data: Candidate, db: DB, active: Active) -> Candidate:
    row = resume_for(db, active.owner_id, key)
    row.profile = data.model_dump_json()
    row.reviewed = True
    row.updated_at = now()
    audit(db, active.owner_id, "career.resume.reviewed", key)
    db.commit()
    return data


@router.delete("/resumes/{key}", status_code=204)
def delete_resume(key: UUID, db: DB, active: Active) -> None:
    owner = active.owner_id
    service.state_for(db, owner, True)
    row = resume_for(db, owner, key)
    for job in db.scalars(
        select(Opportunity)
        .where(Opportunity.owner_id == owner, Opportunity.tracking.is_not(None))
        .with_for_update()
    ):
        tracking = json.loads(job.tracking or "{}")
        if tracking.get("resume") == str(key):
            tracking["resume"] = None
            job.tracking = json.dumps(tracking)
    db.delete(row)
    audit(db, active.owner_id, "career.resume.removed", key)
    db.commit()


def owned(db: DB, owner: UUID, key: UUID, lock: bool = False) -> Opportunity:
    stmt = select(Opportunity).where(
        Opportunity.owner_id == owner, Opportunity.id == key
    )
    job = db.scalar(stmt.with_for_update() if lock else stmt)
    if not job:
        raise missing()
    return job


@router.get("/jobs/{key}")
def detail(key: UUID, db: DB, active: Active) -> Json:
    owner = active.owner_id
    job = owned(db, owner, key)
    timeline = db.scalars(
        select(CareerEvent)
        .where(CareerEvent.owner_id == owner, CareerEvent.job_id == key)
        .order_by(CareerEvent.created_at.desc())
    )
    c, current = service.candidate(db, owner)
    p = Settings.model_validate_json(service.state_for(db, owner).settings)
    score = compatibility(
        job, c, p, now().astimezone(ZoneInfo(p.timezone)).date(), service.track(job)
    )
    refs = list(
        db.scalars(
            select(Bookmark)
            .where(Bookmark.owner_id == owner)
            .order_by(Bookmark.published.desc().nullslast())
        )
    )
    return dict(
        id=key,
        description=job.listing.get("description") or job.description,
        board=job.listing.get("board"),
        current=current,
        history=[
            dict(at=e.created_at, kind=e.kind, detail=json.loads(e.detail))
            for e in timeline
        ],
        mail=service.mail_matches(job, service.career_mail(db, owner)),
        kit=practice.prepare(job, c, score, refs),
    )


@router.put("/jobs/{key}")
def update(key: UUID, data: Tracking, db: DB, active: Active) -> Json:
    service.state_for(db, active.owner_id, True)
    job = owned(db, active.owner_id, key, True)
    data = Tracking.model_validate(
        {**service.track(job), **data.model_dump(exclude_unset=True)}
    )
    if data.resume:
        resume_for(db, active.owner_id, data.resume)
    if data.stage == "Applied" and not data.applied:
        p = Settings.model_validate_json(
            service.state_for(db, active.owner_id).settings
        )
        data.applied = now().astimezone(ZoneInfo(p.timezone)).date()
    job.status = data.stage
    job.notes = data.notes
    job.tracking = data.model_dump_json(exclude={"stage", "notes"})
    service.event(db, job, "Application", data.model_dump(mode="json"))
    audit(db, active.owner_id, "career.application.updated", key)
    db.commit()
    return service.track(job)


@router.post("/jobs/{key}/practice")
def practice_answer(key: UUID, data: Answer, db: DB, active: Active) -> Json:
    job = owned(db, active.owner_id, key)
    question = next((q for q in practice.bank(job) if q["key"] == data.key), None)
    if not question:
        raise missing()
    evaluation = practice.evaluate(question, data.answer)
    service.event(db, job, "Mock interview", evaluation)
    audit(db, active.owner_id, "career.mock.reviewed", key)
    db.commit()
    return evaluation
