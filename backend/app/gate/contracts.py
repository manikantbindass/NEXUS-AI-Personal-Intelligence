from datetime import date
from decimal import Decimal
from typing import Any, Literal, Self

from pydantic import Field, HttpUrl, model_validator

from app.schemas import Input, Name, Title

Json = dict[str, Any]
Difficulty = Literal["Easy", "Medium", "Difficult", "Advanced"]
Level = Literal["Beginner", "Intermediate", "Advanced", "GATE"]
Kind = Literal["MCQ", "MSQ", "NAT"]


class Profile(Input):
    year: int = Field(ge=1990, le=2100)
    paper: str = Field(pattern=r"^[A-Z][A-Z0-9]{1,5}$")
    discipline: Name
    exam: date | None = None
    start: date
    hours: float = Field(default=2, ge=0.25, le=16, allow_inf_nan=False)
    days: list[int] = Field(
        default_factory=lambda: list(range(7)), min_length=1, max_length=7
    )
    level: Level = "Beginner"
    target_score: int | None = Field(default=None, ge=0, le=1000)
    target_marks: float | None = Field(default=None, ge=0, le=100)
    strong: str = Field(default="", max_length=400)
    weak: str = Field(default="", max_length=400)
    difficulty: Difficulty = "Medium"
    language: Name = "English"
    intervals: list[int] = Field(
        default_factory=lambda: [1, 3, 7, 14, 30], min_length=1, max_length=10
    )
    block: int = Field(default=45, ge=10, le=180)
    structure: list[
        Literal["Concept", "Example", "Practice", "Error review", "Revision"]
    ] = Field(
        default=[
            "Concept",
            "Example",
            "Practice",
            "Error review",
            "Revision",
        ],
        min_length=1,
        max_length=5,
    )
    busy: list[date] = Field(default_factory=list, max_length=100)
    revision_target: int = Field(default=3, ge=1, le=20)
    scheduled: bool = False
    at: str = Field(default="07:00", pattern=r"^(?:[01]\d|2[0-3]):[0-5]\d$")
    weekly_day: int = Field(default=2, ge=0, le=6)

    @model_validator(mode="after")
    def validate_plan(self) -> Self:
        if self.exam and (self.exam.year != self.year or self.exam < self.start):
            raise ValueError("Check examination dates")
        if (
            not set(self.days) <= set(range(7))
            or self.intervals != sorted(set(self.intervals))
            or not 1 <= self.intervals[0] <= self.intervals[-1] <= 365
        ):
            raise ValueError("Check study days and intervals")
        return self


class Reference(Input):
    url: str = Field(default="", max_length=2048)

    @model_validator(mode="after")
    def link(self) -> Self:
        if self.url:
            u = HttpUrl(self.url)
            if u.scheme != "https" or u.username or u.password:
                raise ValueError("Use a public HTTPS source")
            self.url = str(u)
        return self


class Topic(Reference):
    subject: Name
    unit: Name
    topic: Name
    subtopics: str = Field(default="", max_length=400)
    prerequisite: str = Field(default="", max_length=200)
    version: Name


class Progress(Input):
    topic: Name
    confidence: int = Field(ge=0, le=5)
    challenge: Difficulty = "Medium"
    completed: bool
    recall: Literal["Remembered", "Forgotten"] | None = None


class Note(Reference):
    title: Title
    topic: Name
    category: Literal[
        "Note", "Formula", "Definition", "Theorem", "Shortcut", "Mistake"
    ] = "Note"
    tags: str = Field(default="", max_length=300)
    text: str = Field(min_length=1, max_length=100000)
    saved: bool = False


class Question(Reference):
    topic: Name
    statement: str = Field(min_length=8, max_length=1800)
    kind: Kind
    difficulty: Difficulty
    marks: Literal[1, 2]
    options: list[Name] = Field(default_factory=list, max_length=4)
    answer: str = Field(min_length=1, max_length=60)
    solution: str = Field(min_length=1, max_length=2000)
    hint: str = Field(default="", max_length=350)
    source_year: int | None = Field(default=None, ge=1990, le=2100)
    source_number: str = Field(default="", max_length=60)

    @model_validator(mode="after")
    def verify(self) -> Self:
        self.answer = self.answer.strip().upper()
        if not self.solution.strip() or len(self.statement.strip()) < 8:
            raise ValueError("Empty question")
        if self.kind == "NAT":
            values = self.answer.split(":")
            if (
                self.options
                or len(values) > 2
                or not all(number(v) for v in values)
                or Decimal(values[0]) > Decimal(values[-1])
            ):
                raise ValueError("Invalid answer range")
        elif (
            len(self.options) != 4
            or len({s.casefold() for s in self.options}) != 4
            or not choices(self.kind, self.answer)
        ):
            raise ValueError("Invalid choices")
        return self


def number(s: str) -> bool:
    import re

    return bool(re.fullmatch(r"[+-]?(?:\d{1,18}(?:\.\d{0,12})?|\.\d{1,12})", s))


def choices(kind: str, s: str) -> bool:
    return (
        bool(s)
        and set(s) <= set("ABCD")
        and len(set(s)) == len(s)
        and (kind == "MSQ" or len(s) == 1)
    )


class Start(Input):
    mode: Literal["Practice", "Mock", "Full mock"] = "Practice"
    source: Literal[
        "Generated", "Official", "Imported", "Mistakes", "Bookmarks", "Yesterday"
    ] = "Generated"
    topics: list[Name] = Field(default_factory=list, max_length=80)
    count: int = Field(default=5, ge=1, le=65)
    kind: Kind | Literal["Concept", "Assertion"] | None = None
    difficulty: Difficulty | None = None
    minutes: int = Field(default=10, ge=1, le=240)
    hints: bool = False
    penalty: bool = True
    paper_set: Literal["CS1", "CS2", "DA"] | None = None
    ids: list[Name] = Field(default_factory=list, max_length=65)


class Response(Input):
    index: int = Field(ge=0, le=64)
    answer: str = Field(max_length=40, default="")
    review: bool = False
    cursor: int = Field(ge=0, le=64)
    revision: int = Field(ge=0)


class Feedback(Input):
    key: Name
    action: Literal["bookmark", "flag", "resolve"]
    value: bool


class Tutor(Input):
    topic: Name
    prompt: str = Field(min_length=1, max_length=600)
    level: Level


class Plan(Input):
    topic: Name | None = None
    subject: Name | None = None
    days: int = Field(default=7, ge=1, le=7)
