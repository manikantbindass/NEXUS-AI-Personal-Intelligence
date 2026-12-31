"""Private practice sets. No external service receives the source or the answers."""

import re
from datetime import date
from decimal import Decimal
from typing import Annotated, Literal, Self
from uuid import UUID
from zoneinfo import ZoneInfo

import anyio
from anyio import to_process
from fastapi import APIRouter, Header, HTTPException, Request, Response
from pydantic import Field, model_validator
from sqlalchemy import select

from app.auth import Active, now
from app.career.api import read_document
from app.dashboard import StudyView, lookup
from app.database import DB, audit
from app.models import StudyEntry, UserProfile
from app.practice_pdf import render
from app.schemas import Input
from app.workspace import missing

router = APIRouter(prefix="/v1/dashboard/tests", tags=["Exam practice"])
slots = anyio.CapacityLimiter(2)
ExamName = Annotated[str, Field(min_length=1, max_length=72, pattern=r"\S")]
Option = Annotated[str, Field(min_length=1, max_length=220)]
Answer = Annotated[str, Field(max_length=2500, pattern=r"^[^\x00]*$")]
NUMBER = r"[+-]?(?:\d+(?:\.\d*)?|\.\d+)"


class Question(Input):
    kind: Literal["MCQ", "Multiple", "Numerical", "Short", "Descriptive"]
    topic: Annotated[str, Field(min_length=1, max_length=130)]
    prompt: Annotated[str, Field(min_length=1, max_length=650)]
    options: list[Option] = Field(max_length=4)
    key: Annotated[str, Field(min_length=1, max_length=700)]
    why: Annotated[str, Field(max_length=650)]

    @model_validator(mode="after")
    def valid_key(self) -> Self:
        if self.kind in ("MCQ", "Multiple"):
            if (
                len(set(self.options)) != 4
                or not re.fullmatch(
                    "[A-D]" if self.kind == "MCQ" else "[A-D]{2,4}", self.key
                )
                or self.key != "".join(sorted(set(self.key)))
            ):
                raise ValueError("Invalid choices")
        elif self.options or (
            self.kind == "Numerical" and not re.fullmatch(NUMBER, self.key)
        ):
            raise ValueError("Invalid format")
        return self

    def matches(self, answer: str) -> bool:
        if self.kind == "Numerical":
            return bool(re.fullmatch(NUMBER, answer.strip())) and Decimal(
                answer.strip()
            ) == Decimal(self.key)
        return answer == self.key


class Paper(Input):
    label: Annotated[str, Field(min_length=1, max_length=180)]
    questions: list[Question] = Field(min_length=1, max_length=6)


class Export(Input):
    exam: ExamName
    paper: Paper
    solutions: bool = False


class Booking(Input):
    exam: ExamName
    day: date
    at: str = Field(pattern=r"^(?:[01]\d|2[0-3]):[0-5]\d$")
    minutes: int = Field(ge=5, le=180, strict=True)
    paper: Paper


class Responses(Input):
    answers: list[Answer] = Field(min_length=1, max_length=6)


class Attempt(Input):
    paper: Paper
    answers: list[Answer] | None = None


@router.post("/material")
async def material(
    request: Request, db: DB, active: Active, x_filename: Annotated[str, Header()]
) -> dict[str, str]:
    _, _, result = await read_document(request, x_filename, text_only=True)
    audit(db, active.owner_id, "practice.extracted")
    db.commit()
    return {"text": str(result["text"])}


@router.post("/pdf", response_class=Response)
async def pdf(data: Export, active: Active) -> Response:
    try:
        slots.acquire_nowait()
    except anyio.WouldBlock:
        raise HTTPException(429, "Paper export is busy. Try again shortly.") from None
    try:
        with anyio.fail_after(20):
            content = await to_process.run_sync(
                render, data.model_dump_json(), cancellable=True
            )
    except Exception:
        raise HTTPException(
            422, "Unable to export this paper. Shorten long topics and retry."
        ) from None
    finally:
        slots.release()
    return Response(
        content,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="nexus-practice.pdf"'},
    )


@router.post("", response_model=StudyView, status_code=201)
def schedule(data: Booking, db: DB, active: Active) -> StudyEntry:
    owner = active.owner_id
    zone = db.scalars(
        select(UserProfile.timezone)
        .where(UserProfile.owner_id == owner)
        .with_for_update()
    ).one()
    if data.day < now().astimezone(ZoneInfo(zone)).date():
        raise HTTPException(422, "Choose today or later.")
    if db.scalar(
        select(StudyEntry.id)
        .where(
            StudyEntry.owner_id == owner,
            StudyEntry.day == data.day,
            StudyEntry.test_time == data.at,
        )
        .limit(1)
    ):
        raise HTTPException(409, "A test starts at that time. Pick another slot.")
    entry = StudyEntry(
        owner_id=owner,
        day=data.day,
        test_time=data.at,
        title=f"{data.at} · {data.exam.strip()} practice",
        subject="Exam · " + data.exam.strip(),
        kind="Mock",
        minutes=data.minutes,
        questions=0,
        correct=0,
        completed=False,
        exam_paper=Attempt(paper=data.paper).model_dump_json(),
    )
    db.add(entry)
    db.flush()
    audit(db, owner, "practice.scheduled", entry.id)
    db.commit()
    return entry


def snapshot(entry: StudyEntry) -> Attempt:
    if not entry.exam_paper:
        raise missing()
    return Attempt.model_validate_json(entry.exam_paper)


@router.get("/{item_id}")
def read(item_id: UUID, db: DB, active: Active) -> Attempt:
    return snapshot(lookup(db, active, StudyEntry, item_id))


@router.post("/{item_id}/submit", response_model=StudyView)
def submit(item_id: UUID, data: Responses, db: DB, active: Active) -> StudyEntry:
    entry = lookup(db, active, StudyEntry, item_id)
    attempt = snapshot(entry)
    if entry.completed:
        raise HTTPException(409, "Already submitted.")
    zone = db.scalars(
        select(UserProfile.timezone).where(UserProfile.owner_id == active.owner_id)
    ).one()
    if entry.day > now().astimezone(ZoneInfo(zone)).date():
        raise HTTPException(422, "This test is scheduled for a later day.")
    if len(data.answers) != len(attempt.paper.questions):
        raise HTTPException(422, "Include a response for each question, even if blank.")
    attempt.answers = data.answers
    for q, a in zip(attempt.paper.questions, data.answers, strict=True):
        if q.kind in ("MCQ", "Multiple", "Numerical"):
            entry.questions += 1
            entry.correct += int(q.matches(a))
    if entry.questions == 0:
        entry.kind = "Study"
    entry.completed = True
    entry.exam_paper = attempt.model_dump_json()
    audit(db, active.owner_id, "practice.submitted", entry.id)
    db.commit()
    return entry
