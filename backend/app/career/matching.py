"""Deterministic compatibility. Unknown evidence is neutral, never a veto."""

import re
from datetime import date

from app.models import Opportunity

from .contracts import Candidate, Json, Settings, csv
from .documents import detect
from .sources import requirements

WEIGHTS = {
    "required": 35,
    "preferred": 10,
    "projects": 10,
    "experience": 12,
    "education": 8,
    "location": 10,
    "employment": 5,
    "seniority": 10,
}


def terms(value: str) -> str:
    return re.sub(r"[\W_]+", "", value.casefold())


def compatibility(
    j: Opportunity, c: Candidate, p: Settings, today: date, tracking: Json
) -> Json:
    source: Json = j.listing or requirements(j.description)
    required = csv(j.skills) or {v.lower() for v in source["required"]}
    preferred = {v.lower() for v in source["preferred"]} - required
    known = csv(c.skills)
    projects = {v.lower() for v in detect(c.projects)}
    years = source["years"]
    if years is None:
        years = {"Fresher": 0, "0–2 years": 0, "2+ years": 2}.get(j.experience)
    location = j.location.casefold()
    india = bool(
        re.search(
            r"\b(india|bengaluru|bangalore|hyderabad|pune|chennai|mumbai|delhi|gurugram|noida|kolkata)\b",
            location,
        )
    )
    wanted = csv(p.locations)
    geo = any(
        x
        and (
            x in location + " " + j.mode.lower()
            or (india and x == "india " + j.mode.lower())
            or (not india and j.mode == "Remote" and x == "international remote")
        )
        for x in wanted
    )
    mode_unknown = j.mode == "Unspecified" or location == "unspecified"
    senior = bool(
        re.search(
            r"\b(senior|sr|staff|principal|lead|manager|director|head)\b", j.title, re.I
        )
    )
    early = bool(
        re.search(
            r"\b(intern(ship)?|graduate|junior|entry.level|fresher)\b", j.title, re.I
        )
    ) or j.experience in ("Fresher", "0–2 years")
    levels = csv(p.levels)
    level_ok = any(
        terms(x) in terms(j.title) or terms(x) == terms(j.experience) for x in levels
    )
    junior_pref = bool(
        levels & {"fresher", "entry-level", "0–2 years", "internship", "graduate"}
    )
    employment = source.get("employment", "")
    education = source["education"]
    degree = re.search(r"bachelor|master|ph\.?d|b\.?tech", education, re.I)

    def ratio(items: set[str], have: set[str]) -> float | None:
        return len(items & have) / len(items) if items else None

    values: dict[str, float | None] = {
        "required": ratio(required, known) if known else None,
        "preferred": ratio(preferred, known) if known else None,
        "projects": ratio(required | preferred, projects) if c.projects else None,
        "experience": float(years == 0 or (c.years or 0) >= years)
        if years is not None and (years == 0 or c.years is not None)
        else None,
        "education": float(terms(degree[0]) in terms(c.education))
        if degree and c.education
        else None,
        "location": float(geo) if wanted and (geo or not mode_unknown) else None,
        "employment": float(any(terms(s) in terms(employment) for s in csv(p.types)))
        if employment and p.types
        else None,
        "seniority": float(level_ok or (early and junior_pref and not senior))
        if levels and (senior or early or level_ok)
        else None,
    }
    points = {
        k: round(WEIGHTS[k] * (v if v is not None else 0.5), 2)
        for k, v in values.items()
    }
    score = round(sum(points.values()))
    unknown = [k for k, v in values.items() if v is None]
    missing = sorted(required - known)
    risks = [f"Check {k}" for k, v in values.items() if v == 0]
    if not known:
        risks.append(
            "No demonstrated skills recorded. Confirm your resume to refine this estimate."
        )
    if not j.source_key:
        risks.append("User-supplied listing")
    if j.mode == "Remote" and not india:
        risks.append("Verify international eligibility")
    if source.get("closed"):
        risks.append("No longer listed on source board")
    deadline = tracking.get("deadline") or source.get("deadline")
    remaining = (date.fromisoformat(deadline) - today).days if deadline else None
    if remaining is not None and remaining < 0:
        risks.append("Deadline passed")
    published = source.get("published")
    age = (today - date.fromisoformat(published)).days if published else None
    fresh = age is not None and 0 <= age < 7
    relevant = any(terms(role) in terms(j.title) for role in csv(p.roles))
    growth = sorted(set(csv(p.interests)) & ((required | preferred) - known))
    reasons = {
        "compatibility": round(score * 0.65, 2),
        "level": 7 if values["seniority"] == 1 else 0,
        "role": 7 if relevant else 0,
        "published this week": 5 if fresh else 0,
        "location": 5 if geo else 0,
        "learning": 3 if growth else 0,
        "deadline within 7 days": 3
        if remaining is not None and 0 <= remaining <= 7
        else 0,
        "board source": 5 if j.source_key else 0,
    }
    closed = bool(
        source.get("closed")
        or j.status in ("Closed", "Rejected", "Withdrawn")
        or (remaining is not None and remaining < 0)
    )
    return dict(
        score=score,
        band="Strong"
        if score >= 80
        else "Possible"
        if score >= 60
        else "Stretch"
        if score >= 40
        else "Poor",
        points=points,
        unknown=unknown,
        matched=sorted(known & (required | preferred)),
        missing=missing,
        optional=sorted(preferred - known),
        risks=risks,
        reasons=reasons,
        rank=sum(reasons.values()),
        growth=growth,
        deadline=deadline,
        fresh=fresh,
        closed=closed,
        education=education,
        years=years,
        employment=employment,
        preferred=sorted(preferred),
        mentions=source.get("mentions", []),
        tip="Consider applying despite preferred gaps."
        if required and not missing and preferred - known
        else "Confirm eligibility and source details before applying.",
    )
