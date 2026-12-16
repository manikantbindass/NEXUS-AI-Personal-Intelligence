from datetime import date
from typing import Any, Literal, Self
from uuid import UUID

from pydantic import AwareDatetime, Field, model_validator

from app.schemas import Input, Name, ProfileUpdate

Json = dict[str, Any]
Stage = Literal[
    "Saved",
    "Interview",
    "Offer",
    "Discovered",
    "Shortlisted",
    "Ready to apply",
    "Applied",
    "Assessment pending",
    "Interview scheduled",
    "Interview completed",
    "Offer received",
    "Rejected",
    "Withdrawn",
    "Closed",
]
ACTIVE = {
    "Applied",
    "Assessment pending",
    "Interview scheduled",
    "Interview completed",
    "Interview",
    "Offer received",
    "Offer",
}
ROLES = "Frontend Developer, Backend Developer, Full-Stack Developer, Software Engineer, API Developer, AI Engineer, AI Application Developer, RAG Developer, LLM Application Developer, Blockchain Developer, IT Security Analyst, IAM / Okta Administrator, Security and Compliance Analyst"
TECH = "Java, JavaScript, TypeScript, React, Next.js, Node.js, Python, MERN, REST APIs, AI, LLM, RAG, Vector databases, Cloud, Blockchain, IAM, Okta, SSO, MFA, SOC 2"


class Board(Input):
    provider: Literal["greenhouse", "lever"]
    slug: str = Field(pattern=r"^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$")
    company: Name

    @property
    def key(self) -> str:
        return self.provider + ":" + self.slug.lower()


class Settings(Input):
    locations: str = Field(
        default="India remote, India hybrid, India on-site, International remote",
        max_length=600,
    )
    levels: str = Field(
        default="Fresher, Entry-level, 0–2 years, Internship, Graduate", max_length=350
    )
    roles: str = Field(default=ROLES, max_length=1200)
    interests: str = Field(default=TECH, max_length=800)
    types: str = Field(default="Full-time, Internship, Graduate", max_length=300)
    boards: list[Board] = Field(default_factory=list, max_length=5)
    scheduled: bool = False
    daily: bool = True
    weekly: bool = True
    timezone: str = Field(default="Asia/Kolkata", max_length=64)
    at: str = Field(default="10:30", pattern=r"^(?:[01]\d|2[0-3]):[0-5]\d$")

    @model_validator(mode="after")
    def validate_settings(self) -> Self:
        ProfileUpdate.valid_zone(self.timezone)
        if len({b.key for b in self.boards}) != len(self.boards):
            raise ValueError("Duplicate source")
        return self


class Candidate(Input):
    summary: str = Field(default="", max_length=1500)
    skills: str = Field(default="", max_length=1000)
    education: str = Field(default="", max_length=1300)
    internships: str = Field(default="", max_length=1300)
    experience: str = Field(default="", max_length=2000)
    projects: str = Field(default="", max_length=2000)
    certifications: str = Field(default="", max_length=900)
    achievements: str = Field(default="", max_length=900)
    years: float | None = Field(default=None, ge=0, le=80, allow_inf_nan=False)


class Tracking(Input):
    applied: date | None = None
    resume: UUID | None = None
    recruiter: str = Field(default="", max_length=300)
    interview: AwareDatetime | None = None
    follow_up: date | None = None
    deadline: date | None = None
    notes: str = Field(default="", max_length=3000)
    stage: Stage


class Answer(Input):
    key: str = Field(min_length=1, max_length=50)
    answer: str = Field(min_length=5, max_length=3000)


def csv(text: str) -> set[str]:
    return {w.strip().casefold() for w in text.split(",") if w.strip()}
