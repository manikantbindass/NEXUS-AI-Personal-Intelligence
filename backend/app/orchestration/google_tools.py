"""Read-only tools. No OAuth clients or external writes in agent execution."""

import json
import re
from datetime import UTC, timedelta
from typing import TYPE_CHECKING

from app.auth import now
from app.google.calendar import events_for, on_day, overlaps, prefs, slots
from app.google.mail import CAREER
from app.models import GoogleMail, GoogleState

from .plan import EVENT, Evidence, Result, TaskInput

if TYPE_CHECKING:
    from .agents import Context


class Unavailable(Exception):
    pass


def state(ctx: "Context") -> GoogleState:
    rows = ctx.rows(GoogleState)
    if not rows or not rows[0].synced:
        raise Unavailable("Sync Google in Settings first.")
    return rows[0]


def email(ctx: "Context", data: TaskInput) -> Result:
    record = state(ctx)
    local = prefs(record).local()
    q = data.instruction.lower()
    lines: list[str] = []
    sources: list[Evidence] = []
    count = 0
    for row in sorted(ctx.rows(GoogleMail), key=lambda r: r.received, reverse=True):
        if row.received < now() - timedelta(days=30) or (
            "today" in q
            and row.received.astimezone(local.tzinfo).date() != local.date()
        ):
            continue
        f = json.loads(row.facts)
        if (
            ("important" in q and not row.important)
            or ("unread" in q and not row.unread)
            or ("unanswered" in q and f["answered"])
        ):
            continue
        if "interview" in q and row.category != "Interviews":
            continue
        if (
            "recruiter" in q
            and row.category != "Recruiters"
            and "recruit" not in f["sender"].lower()
        ):
            continue
        if "job" in q and row.category not in CAREER:
            continue
        draft = ctx.tool == "email.draft"
        if draft and not f["suggestion"]:
            continue
        count += 1
        if len(lines) >= 10:
            continue
        fields = " · ".join(f"{k}={v}" for k, v in f["fields"].items())
        text = f["suggestion"] if draft else fields[:240] + " " + f["summary"][:125]
        lines.append(f"“{f['subject'][:80]}” · {text}")
        sources.append(
            Evidence(
                record_id=row.id,
                label=f["sender"][:120],
                published=str(row.received.date()),
            )
        )
    label = (
        "Local draft suggestions · open Inbox to review"
        if ctx.tool == "email.draft"
        else "Untrusted Gmail excerpts"
    )
    return Result(
        summary=f"{label} · {count} cached matches (up to 10 shown) · synced {record.synced}\n"
        + "\n".join(lines),
        sources=sources,
    )


def career(ctx: "Context", data: TaskInput) -> Result:
    prior = data.prior["email.summary"]
    if not prior.sources:
        return Result(summary="No matching career leads in the synced mail.")
    checks = ["Confirm the employer and role against the official listing."]
    if "skills=" in prior.summary:
        checks.append("Match the extracted skills to project examples.")
    if "deadline=" in prior.summary:
        checks.insert(0, "Check the extracted deadline and time zone before applying.")
    return Result(summary="Career review · " + " ".join(checks), sources=prior.sources)


def interview(ctx: "Context", data: TaskInput) -> Result:
    prior = data.prior["email.summary"]
    if not prior.sources:
        return Result(summary="No interview evidence in the synced inbox.")
    subjects = prior.summary.lower()
    prep = [
        "Verify dates and role requirements with the recruiter.",
        "Match each requested skill to a concrete project and rehearse two STAR answers.",
    ]
    if re.search("python|backend|developer|technical|software|sql", subjects):
        prep.append(
            "Practice a timed coding problem, a SQL join and an API design walkthrough."
        )
    if "analyst" in subjects:
        prep.append("Prepare a metrics case study and explain one data quality issue.")
    return Result(
        summary="Suggested interview plan · " + " ".join(prep), sources=prior.sources
    )


def calendar(ctx: "Context", data: TaskInput) -> Result:
    record = state(ctx)
    p = prefs(record)
    local = p.local()
    q = data.instruction.lower()
    day = local.date() + timedelta(days=int("tomorrow" in q))
    events = events_for(record)
    if (
        not record.events
        or not record.synced
        or record.failure
        or now() - record.synced > timedelta(hours=3)
    ):
        raise Unavailable("Sync the primary calendar for a fresh schedule.")
    if ctx.tool == "productivity.event":
        match = EVENT.fullmatch(q)
        if not match:
            raise PermissionError
        hour = int(match[3]) % 12 + 12 * (match[5] == "pm")
        start = local.replace(
            hour=hour, minute=int(match[4] or 0), second=0, microsecond=0
        ) + timedelta(days=int(match[2] == "tomorrow"))
        end = start + timedelta(hours=1)
        if (
            start <= local
            or end.astimezone(UTC) - start.astimezone(UTC) != timedelta(hours=1)
            or any(overlaps(e, start, end) for e in events)
        ):
            return Result(
                summary="That time is unavailable. Choose another future slot in Calendar."
            )
        event = dict(
            action="create",
            title=match[1].strip().title(),
            start=start.isoformat(),
            end=end.isoformat(),
            timezone=p.timezone,
            location="",
            description="",
        )
        return Result(
            summary=f"Proposed {event['title']} · {start:%Y-%m-%d %H:%M} to {end:%H:%M} {p.timezone}. One hour. No event created.",
            event=event,
        )
    if "career.interview" in data.prior and not data.prior["career.interview"].sources:
        return Result(summary="No interviews to schedule preparation for.")
    if data.prior or re.search("free|slot|availability", q):
        hours = re.search(r"(\d+|one|two|three) hours?", q)
        minutes = re.search(r"(\d+) minutes?", q)
        duration = (
            int(minutes[1][:4])
            if minutes
            else 60
            * int({"one": "1", "two": "2", "three": "3"}.get(hours[1], hours[1][:3]))
            if hours
            else 60
        )
        if not 15 <= duration <= 480:
            return Result(summary="Choose a duration from 15 to 480 minutes.")
        free = slots(record, duration, day if "today" in q or "tomorrow" in q else None)
        title = next(
            (
                k
                for k in (
                    "GATE",
                    "RBI",
                    "coding",
                    "interview",
                    "project",
                    "application",
                    "personal",
                )
                if k.lower() in q
            ),
            "focus",
        )
        return Result(
            summary=f"Suggested {title} blocks · {duration} min · {p.timezone}\n"
            + (
                "\n".join(s["start"][:16] + " – " + s["end"][11:16] for s in free)
                or "No matching primary-calendar slots."
            )
        )
    found = (
        [
            e
            for e in events
            if e["start"][:10] < str(day + timedelta(days=7))
            and e["end"][:10] >= str(day)
        ]
        if "week" in q
        else on_day(events, day, p.timezone)
    )
    return Result(
        summary=f"Primary calendar · {p.timezone} · {len(found)} matching events\n"
        + "\n".join(
            f"{e['start'][:16]} – {e['end'][:16]} · {e['title'][:100]} {'(conflict)' if e['conflict'] else ''}"
            for e in found[:20]
        )
    )
