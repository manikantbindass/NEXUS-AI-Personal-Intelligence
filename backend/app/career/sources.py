"""Public job-board reads only. Never request a URL from a listing."""

import html
import json
import re
import time
from datetime import date
from threading import Lock
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit
from urllib.robotparser import RobotFileParser

import httpx
from pydantic import HttpUrl, ValidationError

from app.google.mail import Plain, clean

from .contracts import Board, Json
from .documents import detect

HOST = {
    "greenhouse": "https://boards-api.greenhouse.io",
    "lever": "https://api.lever.co",
}
AGENT = "NexusCareer"
lock = Lock()
previous: dict[str, float] = {}


class FeedError(Exception):
    pass


def canonical(url: str) -> str:
    parts = urlsplit(url)
    query = sorted(
        (k, v)
        for k, v in parse_qsl(parts.query)
        if not k.lower().startswith(("utm_", "gh_src", "referrer", "lever-source"))
    )
    return urlunsplit(
        (
            parts.scheme.lower(),
            parts.netloc.lower(),
            parts.path.rstrip("/"),
            urlencode(query),
            "",
        )
    )


def plain(value: str) -> str:
    parser = Plain()
    parser.feed(html.unescape(value))
    return "\n".join(clean(s) for s in parser.chunks if clean(s))[:30000]


def requirements(text: str) -> Json:
    required: set[str] = set()
    preferred: set[str] = set()
    mentions: set[str] = set()
    section = mentions
    for line in text.splitlines()[:500]:
        if re.search("preferred|nice.to.have|bonus|a plus|desirable", line, re.I):
            section = preferred
        elif re.search(
            r"\b(?:required|minimum|must.have|qualifications|requirements|what you bring|what we.re looking for|you (?:have|need)|experience (?:in|with)|proficien(?:t|cy) in|knowledge of)\b",
            line,
            re.I,
        ):
            section = required
        elif re.match(
            r"(?:benefits|about |perks|our mission|compensation|responsibilities|what we offer|equal opportunity)",
            line,
            re.I,
        ):
            section = mentions
        skills = detect(line)
        if re.search(
            r"\b(?:not required|no experience (?:in|with)|optional)\b", line, re.I
        ):
            mentions.update(skills)
        else:
            section.update(skills)
    years = re.search(
        r"\b(\d{1,2})(?:\s*(?:[-–]|to)\s*\d{1,2})?\+?\s*(?:years?|yrs?)\b"
        r"(?=\s+(?:of\s+)?(?:[\w-]+\s+){0,4}(?:experience|working|building|developing)\b)",
        text,
        re.I,
    )
    education = re.search(
        r"\b(?:bachelor|master|degree|B\.?Tech|B\.?E\.|Ph\.?D)\b[^\n.]{0,110}",
        text,
        re.I,
    )
    salary = re.search(
        r"(?:USD|INR|[$₹€£])\s*[\d,]+[kK]?\s*(?:to|[-–])\s*(?:USD|INR|[$₹€£])?\s*[\d,]+[kK]?",
        text,
    )
    return dict(
        required=sorted(required),
        preferred=sorted(preferred - required),
        mentions=sorted(mentions - required - preferred),
        years=int(years[1]) if years else None,
        education=education[0] if education else "",
        salary=salary[0] if salary else "",
        experience_text=years[0] if years else "",
    )


def normalize(board: Board, row: Json) -> Json:
    gh = board.provider == "greenhouse"
    cats = row.get("categories") or {}
    title = clean(row["title" if gh else "text"])
    company = clean(row.get("company_name") or board.company)
    url = HttpUrl(row["absolute_url" if gh else "hostedUrl"])
    if (
        url.scheme != "https"
        or url.username
        or url.password
        or not title
        or not row.get("id")
    ):
        raise ValueError
    location = clean(
        ((row.get("location") or {}).get("name") if gh else cats.get("location"))
        or "Unspecified"
    )
    raw_mode = (location if gh else row.get("workplaceType", "") or "").lower()
    mode = next(
        (
            m
            for m in ["Hybrid", "Remote", "On-site"]
            if m.lower().replace("-", "") in raw_mode.replace("-", "").replace(" ", "")
        ),
        "Unspecified",
    )
    text = (
        plain(row.get("content", ""))
        if gh
        else clean(
            "\n".join(
                [
                    row.get("descriptionPlain", ""),
                    *(
                        s.get("text", "") + "\n" + plain(s.get("content", ""))
                        for s in row.get("lists", [])
                    ),
                    row.get("additionalPlain", ""),
                ]
            )
        )[:30000]
    )
    facts = requirements(text)
    if row.get("salaryRange"):
        f = row["salaryRange"]
        facts["salary"] = " ".join(
            str(f.get(k, "")) for k in ("currency", "min", "max", "interval")
        )
    years = facts["years"]
    junior = bool(
        re.search(
            r"\b(?:junior|entry.level|graduate|fresher|intern(?:ship)?)\b", title, re.I
        )
    )
    experience = (
        "2+ years"
        if years is not None and years > 2
        else "Fresher"
        if junior
        else "0–2 years"
        if years is not None
        else "Unspecified"
    )
    deadline = row.get("application_deadline")
    if not deadline and (
        match := re.search(
            r"(?:apply by|deadline)\s*:?\s*(\d{4}-\d\d-\d\d)", text, re.I
        )
    ):
        deadline = match[1]

    def day(value: str | None) -> str:
        try:
            return date.fromisoformat(value[:10]).isoformat() if value else ""
        except ValueError:
            return ""

    # Lever createdAt and Greenhouse updated_at are not publication timestamps.
    return dict(
        key=board.key + ":" + str(row["id"]),
        source=board.key,
        board=("https://job-boards.greenhouse.io/" if gh else "https://jobs.lever.co/")
        + board.slug,
        title=title[:180],
        company=company[:80],
        location=location[:80],
        mode=mode,
        url=str(url),
        description=text,
        experience=experience,
        employment=cats.get("commitment")
        or ("Internship" if re.search(r"\bintern", title, re.I) else ""),
        published=day(row.get("first_published")),
        deadline=day(deadline),
        **facts,
    )


def get(client: httpx.Client, host: str, path: str, delay: float = 1) -> bytes:
    with lock:
        time.sleep(max(0, previous.get(host, 0) + delay - time.monotonic()))
        previous[host] = time.monotonic()
        with client.stream("GET", host + path) as r:
            if r.status_code == 404 and path == "/robots.txt":
                return b""
            if r.status_code != 200:
                raise FeedError(f"HTTP {r.status_code}")
            data = bytearray()
            for chunk in r.iter_bytes(65536):
                data.extend(chunk)
                if len(data) > 8000000:
                    raise FeedError("Feed too large")
            return bytes(data)


def fetch(board: Board) -> list[Json]:
    host = HOST[board.provider]
    gh = board.provider == "greenhouse"
    try:
        with httpx.Client(
            headers={"User-Agent": AGENT + "/1.0"},
            timeout=12,
            trust_env=False,
            follow_redirects=False,
        ) as client:
            robots = RobotFileParser()
            robots.parse(get(client, host, "/robots.txt").decode().splitlines())
            delay = max(1, int(robots.crawl_delay(AGENT) or 1))
            rows: list[Json] = []
            for offset in range(0, 501, 100):
                path = (
                    f"/v1/boards/{board.slug}/jobs?content=true"
                    if gh
                    else f"/v0/postings/{board.slug}?mode=json&limit=100&skip={offset}"
                )
                if not robots.can_fetch(AGENT, host + path) or delay > 10:
                    raise FeedError("Board access restricted")
                body = json.loads(get(client, host, path, delay))
                page = body["jobs"] if gh else body
                if not isinstance(page, list) or len(rows) + len(page) > 500:
                    raise FeedError("Unsupported or oversized board")
                rows.extend(normalize(board, row) for row in page)
                if gh:
                    if body.get("meta", {}).get("total", len(rows)) != len(rows):
                        raise FeedError("Incomplete source response")
                    break
                if len(page) < 100:
                    break
            return rows
    except (
        ValueError,
        KeyError,
        AttributeError,
        TypeError,
        httpx.HTTPError,
        ValidationError,
        AssertionError,
    ) as exc:
        raise FeedError("Board unavailable or invalid response") from exc
