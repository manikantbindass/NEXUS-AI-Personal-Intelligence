from datetime import date
from decimal import Decimal
from typing import Any, Literal, Self
from uuid import UUID

from pydantic import Field, HttpUrl, model_validator

from app.schemas import Input, Name, Title

Json = dict[str, Any]
Period = Literal["daily", "weekly", "monthly"]
TOPICS = [
    "Monetary policy",
    "Banking",
    "Economy",
    "Government",
    "Global finance",
    "Fintech",
    "Regulation",
]
UNITS = {
    **dict.fromkeys(
        [
            "Repo",
            "SDF",
            "MSF",
            "Bank rate",
            "CRR",
            "SLR",
            "GDP growth",
            "CPI inflation",
            "WPI inflation",
            "IIP growth",
            "Unemployment",
            "Bond yield",
            "Credit growth",
            "Deposit growth",
            "Gross NPA ratio",
            "Fiscal deficit / GDP",
            "Current account / GDP",
            "Public debt / GDP",
        ],
        "%",
    ),
    "PMI": "index",
    "IIP": "index",
    "USD/INR": "INR per USD",
    **dict.fromkeys(
        [
            "Reserves",
            "Balance of payments",
            "Exports",
            "Imports",
            "FDI",
            "FPI",
            "Current account",
        ],
        "USD billion",
    ),
    **dict.fromkeys(
        [
            "Government borrowing",
            "Expenditure",
            "Fiscal deficit",
            "Public debt",
            "Open market operations",
        ],
        "INR crore",
    ),
}
RATES = {"Repo", "SDF", "MSF", "Bank rate", "CRR", "SLR"}


class Point(Input):
    name: Name
    value: Decimal = Field(allow_inf_nan=False, max_digits=22, decimal_places=10)
    unit: Name
    country: Name = "India"
    frequency: Literal["Decision", "Monthly", "Quarterly", "Annual", "Weekly", "Daily"]
    period: Name
    status: Literal[
        "Reported", "Provisional", "Revised", "Forecast", "Estimate", "Unknown"
    ] = "Unknown"

    @model_validator(mode="after")
    def valid(self) -> Self:
        import re

        if UNITS.get(self.name) != self.unit or not re.fullmatch(
            {
                "Decision": r"\d{4}-\d{2}-\d{2}",
                "Daily": r"\d{4}-\d{2}-\d{2}",
                "Weekly": r"\d{4}-\d{2}-\d{2}",
                "Monthly": r"\d{4}-(0[1-9]|1[0-2])",
                "Quarterly": r"(FY)?\d{4}-Q[1-4]",
                "Annual": r"(FY)?\d{4}",
            }[self.frequency],
            self.period,
        ):
            raise ValueError("Invalid unit or reference period")
        if self.frequency in ("Daily", "Weekly", "Decision"):
            date.fromisoformat(self.period)
        if self.name in RATES and (
            self.frequency != "Decision" or not 0 <= self.value <= 100
        ):
            raise ValueError("Check policy observation")
        if (
            self.name in ("Unemployment", "Gross NPA ratio", "PMI")
            and not 0 <= self.value <= 100
        ):
            raise ValueError("Check range")
        return self


class Publication(Input):
    source_class: Literal["Primary", "Secondary", "Unknown"] = "Unknown"
    title: str = Field(min_length=3, max_length=500)
    institution: Name
    category: Name
    topic: Name
    url: str = Field(max_length=2048)
    published: date | None
    summary: str = Field(min_length=3, max_length=2200)
    section: str = Field(default="", max_length=240)
    identifier: str = Field(default="", max_length=180)
    department: str = Field(default="", max_length=160)
    revision: str = Field(default="", max_length=120)
    reference: str = Field(default="", max_length=120)
    event: date | None = None
    effective: date | None = None
    deadline: date | None = None
    provisions: str = Field(default="", max_length=700)
    affected: str = Field(default="", max_length=250)
    rationale: str = Field(default="", max_length=600)
    tags: str = Field(default="", max_length=220)
    points: list[Point] = Field(default_factory=list, max_length=120)

    @model_validator(mode="after")
    def safe(self) -> Self:
        u = HttpUrl(self.url)
        if (
            u.scheme != "https"
            or u.username
            or u.password
            or self.topic not in TOPICS
            or not self.summary.strip()
            or not self.title.strip()
        ):
            raise ValueError("Check source metadata")
        self.url = str(u)
        keys = {(p.country, p.name, p.frequency, p.period) for p in self.points}
        if len(keys) != len(self.points):
            raise ValueError("Duplicate observation")
        return self


class Preferences(Input):
    year: int | None = Field(default=None, ge=2000, le=2100)
    at: str = Field(default="07:00", pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    reports: list[Period] = Field(default_factory=list, max_length=3)
    alerts: list[Name] = Field(default_factory=lambda: list(TOPICS), max_length=7)
    lead: int = Field(default=7, ge=0, le=60)
    feeds: dict[str, Literal[6, 12, 24, 168]] = Field(
        default_factory=dict, max_length=16
    )

    @model_validator(mode="after")
    def valid(self) -> Self:
        from .registry import FEEDS

        if set(self.feeds) - FEEDS.keys() or set(self.alerts) - set(TOPICS):
            raise ValueError("Select available sources or topics")
        return self


class Selection(Input):
    topic: Name | None = None

    @model_validator(mode="after")
    def valid_topic(self) -> Self:
        if self.topic is not None and self.topic not in TOPICS:
            raise ValueError("Unknown topic")
        return self


class Research(Selection):
    question: Title = "What developments warrant study?"
    period: Period = "daily"
    end: date | None = None


class Practice(Selection):
    release_id: UUID | None = None
    mode: Literal[
        "MCQ", "MSQ", "Descriptive", "Essay", "Precis", "Case study", "Interview"
    ] = "MCQ"
    count: int = Field(default=1, ge=1, le=20)
    weekly: bool = False


class Answer(Input):
    answer: str = Field(min_length=1, max_length=6000)
