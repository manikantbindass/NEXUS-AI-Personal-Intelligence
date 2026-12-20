import json
from datetime import UTC, date, datetime, timedelta
from typing import Literal, Self
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from pydantic import Field, model_validator

from app.auth import now
from app.models import GoogleState
from app.schemas import Input, ProfileUpdate

from .client import EVENTS, Json, request


class Preferences(Input):
    interval: Literal[0, 15, 30, 60, 180] = 0
    timezone: str = "Asia/Kolkata"
    briefing_time: str = Field(default="07:00", pattern=r"^(?:[01]\d|2[0-3]):[0-5]\d$")
    start: int = Field(default=7, ge=0, le=23)
    end: int = Field(default=21, ge=1, le=24)

    @model_validator(mode="after")
    def valid(self) -> Self:
        ProfileUpdate.valid_zone(self.timezone)
        if self.end <= self.start:
            raise ValueError("Choose an increasing daily window.")
        return self

    def local(self) -> datetime:
        return now().astimezone(ZoneInfo(self.timezone))


def prefs(state: GoogleState) -> Preferences:
    return Preferences.model_validate(state.preferences)


def instant(value: Json, zone: str) -> datetime:
    if "date" in value:
        return datetime.fromisoformat(value["date"]).replace(tzinfo=ZoneInfo(zone))
    moment = datetime.fromisoformat(value["dateTime"])
    if not moment.tzinfo:
        moment = moment.replace(tzinfo=ZoneInfo(value.get("timeZone", zone)))
    return moment.astimezone(ZoneInfo(zone))


def overlaps(event: Json, start: datetime, end: datetime) -> bool:
    return bool(
        event["busy"]
        and datetime.fromisoformat(event["start"]) < end
        and datetime.fromisoformat(event["end"]) > start
    )


def retrieve(token: str, start: datetime, end: datetime, zone: str) -> list[Json]:
    params: Json = {
        "timeMin": start.isoformat(),
        "timeMax": end.isoformat(),
        "singleEvents": "true",
        "orderBy": "startTime",
        "timeZone": zone,
        "maxResults": 100,
        "fields": "nextPageToken,items(id,summary,start,end,location,status,transparency,attendees(self,responseStatus))",
    }
    events: list[Json] = []
    for _ in range(5):
        page = request(EVENTS, token=token, params=params)
        for item in page.get("items", []):
            if item.get("status") == "cancelled" or any(
                a.get("self") and a.get("responseStatus") == "declined"
                for a in item.get("attendees", [])
            ):
                continue
            events.append(
                dict(
                    id=item["id"],
                    title=item.get("summary", "Busy")[:200],
                    location=item.get("location", "")[:300],
                    start=instant(item["start"], zone).isoformat(),
                    end=instant(item["end"], zone).isoformat(),
                    all_day="date" in item["start"],
                    busy=item.get("transparency") != "transparent",
                    conflict=False,
                )
            )
        if not page.get("nextPageToken"):
            break
        params["pageToken"] = page["nextPageToken"]
    else:
        raise HTTPException(409, "Calendar window too large to evaluate safely.")
    for i, event in enumerate(events):
        if event["busy"]:
            for previous in events[:i]:
                if overlaps(
                    previous,
                    datetime.fromisoformat(event["start"]),
                    datetime.fromisoformat(event["end"]),
                ):
                    event["conflict"] = previous["conflict"] = True
    return events


def events_for(state: GoogleState) -> list[Json]:
    events: list[Json] = json.loads(state.events or "[]")
    return events


def on_day(events: list[Json], day: date, zone: str) -> list[Json]:
    start = datetime.combine(day, datetime.min.time(), ZoneInfo(zone))
    return [
        e
        for e in events
        if datetime.fromisoformat(e["start"]) < start + timedelta(days=1)
        and datetime.fromisoformat(e["end"]) > start
    ]


def slots(state: GoogleState, minutes: int = 60, day: date | None = None) -> list[Json]:
    p = prefs(state)
    local = p.local()
    if (
        state.failure
        or not state.events
        or not state.synced
        or now() - state.synced > timedelta(hours=3)
    ):
        return []
    events = events_for(state)
    result: list[Json] = []
    for n in range(7):
        midnight = local.replace(hour=0, minute=0, second=0, microsecond=0) + timedelta(
            days=n
        )
        if day and midnight.date() != day:
            continue
        start = midnight + timedelta(hours=p.start)
        while start + timedelta(minutes=minutes) <= midnight + timedelta(hours=p.end):
            end = start + timedelta(minutes=minutes)
            if (
                start > local
                and end.astimezone(UTC) - start.astimezone(UTC)
                == timedelta(minutes=minutes)
                and not any(overlaps(e, start, end) for e in events)
            ):
                result.append(
                    {
                        "start": start.isoformat(),
                        "end": end.isoformat(),
                        "timezone": p.timezone,
                    }
                )
                if len(result) == 5:
                    return result
                start = end
            else:
                start += timedelta(minutes=30)
    return result
