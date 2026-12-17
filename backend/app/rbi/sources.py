"""Public publisher metadata only. Embedded links never become requests."""

import json
import re
from datetime import date, datetime
from decimal import Decimal
from email.utils import parsedate_to_datetime
from urllib.parse import urljoin, urlsplit
from urllib.robotparser import RobotFileParser
from xml.etree import ElementTree as ET

import httpx

from app.career.sources import FeedError as FeedError
from app.career.sources import get, plain

from .contracts import Json, Point, Publication
from .registry import COUNTRIES, SERIES
from .registry import FEEDS as FEEDS

AGENT = "NexusResearch"


def as_date(s: str) -> date | None:
    if not s:
        return None
    if re.fullmatch(r"\d{1,2} [A-Za-z]{3}, \d{4} [+-]\d{4}", s):
        return datetime.strptime(s, "%d %b, %Y %z").date()
    try:
        return date.fromisoformat(s.strip()[:10])
    except ValueError:
        pass
    try:
        return parsedate_to_datetime(s).date()
    except (TypeError, ValueError, OverflowError):
        pass
    for fmt in (
        "%d %B %Y",
        "%B %d, %Y",
        "%b %d, %Y",
        "%d %b %Y",
        "%d-%m-%Y",
        "%d/%m/%Y",
    ):
        try:
            return datetime.strptime(s.strip(), fmt).date()
        except ValueError:
            pass
    return None


def classify(text: str, default: str) -> str:
    for pattern, topic in [
        (
            r"upi|fintech|digital (?:bank|rupee|lend|payment)|cbdc|account aggregator|cyber|regtech|suptech|payment system",
            "Fintech",
        ),
        (
            r"monetary policy|repo rate|\b(?:mpc|crr|slr|sdf|msf|omo)\b|liquidity|government securities",
            "Monetary policy",
        ),
        (
            r"budget|economic survey|scheme|disinvestment|taxation|public expenditure|fiscal",
            "Government",
        ),
        (
            r"bank|deposit|credit|microfinance|\b(?:hfc|npa|nbfc|kyc|aml|basel)\b|inclusion|fraud",
            "Banking",
        ),
        (
            r"inflation|\b(?:gdp|cpi|wpi|iip|pmi|fdi|fpi)\b|trade deficit|forex|reserves",
            "Economy",
        ),
    ]:
        if re.search(pattern, text, re.I):
            return topic
    return default


def fields(text: str) -> Json:
    data = {}
    for key, label in {
        "department": "issuing department|department",
        "affected": "affected institutions|applicability",
        "provisions": "key provisions|important provisions",
        "revision": "version",
        "identifier": "circular (?:no\\.?|number)",
        "rationale": "rationale|reason",
    }.items():
        match = re.search(rf"(?im)^(?:{label})\s*[:–-]\s*([^\n]{{2,120}})$", text)
        if match:
            data[key] = match[1].strip()
    return data


def stated(text: str, label: str) -> date | None:
    m = re.search(
        rf"(?:{label})\s*[:–-]?\s*(\d{{4}}-\d{{2}}-\d{{2}}|[A-Za-z]{{3,9}} \d{{1,2}}, \d{{4}}|\d{{1,2}} [A-Za-z]{{3,9}} \d{{4}})\b",
        text,
        re.I,
    )
    return as_date(m[1]) if m else None


def decisions(text: str) -> list[Point]:
    """Accept only labelled rates with an explicit decision date."""
    day = stated(text, r"\bdecision date")
    if day is None:
        return []
    points = []
    for name, label in {
        "Repo": "(?:policy )?repo rate",
        "SDF": r"(?:standing deposit facility|sdf) rate",
        "MSF": r"(?:marginal standing facility|msf) rate",
        "Bank rate": "bank rate",
        "CRR": "cash reserve ratio|crr",
        "SLR": "statutory liquidity ratio|slr",
    }.items():
        matches = re.findall(
            rf"^(?:{label})\s*[:–-]\s*(\d{{1,3}}(?:\.\d{{1,6}})?)\s*(?:%|per cent)\.?[ \t]*$",
            text,
            re.I | re.M,
        )
        if len(matches) == 1:
            points.append(
                Point(
                    name=name,
                    period=day.isoformat(),
                    value=Decimal(matches[0]),
                    frequency="Decision",
                    unit="%",
                    status="Reported",
                )
            )
    return points


def rss(key: str, body: bytes) -> list[Publication]:
    spec = FEEDS[key]
    raw = body.decode("utf-8-sig")
    if "\x00" in raw or re.search("<!\\s*(?:DOCTYPE|ENTITY)", raw, re.I):
        raise FeedError("Unsafe XML")
    root = ET.fromstring(raw)
    out = []
    host = urlsplit(spec.root).netloc.removeprefix("www.")
    for item in root.findall(".//{*}item")[:100]:

        def value(tag: str, node: ET.Element = item) -> str:
            return (node.findtext("{*}" + tag) or "").strip()

        title = " ".join(plain(value("title")).split())[:500]
        link = value("link")
        url = urljoin(spec.root, link)
        pub = as_date(value("pubDate") or value("date"))
        if (
            not link
            or not pub
            or len(title) < 3
            or urlsplit(url).netloc.lower().removeprefix("www.") != host
        ):
            continue
        if url.startswith("http://"):
            url = "https://" + url[7:]
        if not url.startswith("https://"):
            continue
        desc = plain(value("description"))[:1500]
        content = title + "\n" + desc
        if key == "pib" and not re.search(
            r"finance|econom|bank|scheme|tax|budget|gdp|trade|inflation|fiscal|commerce|msme",
            content,
            re.I,
        ):
            continue
        category = next(
            (
                label
                for label in [
                    "Master Direction",
                    "Master Circular",
                    "Circular",
                    "Monetary Policy Statement",
                    "Financial Stability Report",
                    "Annual Report",
                ]
                if label.lower() in title.lower()
            ),
            spec.category,
        )
        topic = (
            "Global finance"
            if spec.category == "Global finance"
            else classify(content, "Government" if key == "pib" else "Regulation")
        )
        out.append(
            Publication(
                title=title,
                url=url,
                published=pub,
                institution=spec.institution,
                topic=topic,
                category=category,
                summary=desc
                if len(desc) >= 3 and desc != title
                else "Headline only. Read the original release before drawing conclusions.",
                section="Publisher feed",
                effective=stated(
                    desc, "effective from|effective date|with effect from"
                ),
                deadline=stated(desc, "compliance deadline|comply by"),
                points=decisions(desc) if spec.institution == "RBI" else [],
                **fields(desc),
            )
        )
        if len(out) >= 30:
            break
    if not out:
        raise FeedError("No usable dated entries")
    return out


def indicators(key: str, body: bytes) -> list[Publication]:
    meta, rows = json.loads(body, parse_float=Decimal)
    code, name = SERIES[key]
    vintage = date.fromisoformat(meta["lastupdated"])
    if meta["pages"] != 1 or len(rows) > 100:
        raise FeedError("Incomplete API response")
    points = []
    for r in rows:
        if r["indicator"]["id"] != code or r["countryiso3code"] not in COUNTRIES:
            raise FeedError("Unexpected series")
        if r["value"] is None:
            continue
        points.append(
            Point(
                name=name,
                value=round(Decimal(str(r["value"])), 8),
                unit="%",
                country=COUNTRIES[r["countryiso3code"]],
                frequency="Annual",
                period=r["date"],
            )
        )
    if not points:
        raise FeedError("No observations")
    spec = FEEDS[key]
    return [
        Publication(
            institution="World Bank",
            category="World Development Indicators",
            topic="Economy",
            title=f"{name} · annual country comparison",
            url=spec.root + spec.path,
            identifier=code,
            published=None,
            revision=f"Dataset updated {vintage}",
            section=code,
            summary="Latest nonempty observations by country. API update date only. Individual publication dates unavailable.",
            points=sorted(points, key=lambda p: (p.country, p.period)),
        )
    ]


def fetch(key: str) -> list[Publication]:
    feed = FEEDS[key]
    try:
        with httpx.Client(
            headers={"User-Agent": AGENT + "/1.0", "Accept-Encoding": "identity"},
            timeout=12,
            trust_env=False,
            follow_redirects=False,
        ) as client:
            raw = get(client, feed.root, "/robots.txt").decode("utf-8-sig")
            if re.search(r"<(?:!doctype|html|script)", raw, re.I):
                raise FeedError("Robots response unavailable")
            rules = RobotFileParser()
            rules.parse(raw.splitlines())
            delay = max(int(rules.crawl_delay(AGENT) or 1), 1)
            rate = rules.request_rate(AGENT)
            if rate:
                delay = max(delay, rate.seconds // max(1, rate.requests) + 1)
            if delay > 10 or not rules.can_fetch(AGENT, feed.root + feed.path):
                raise FeedError("Access restricted")
            body = get(client, feed.root, feed.path, delay)
            if len(body) > 2_000_000:
                raise FeedError("Feed exceeds limit")
            return indicators(key, body) if key in SERIES else rss(key, body)
    except (
        ValueError,
        KeyError,
        TypeError,
        AttributeError,
        ET.ParseError,
        ArithmeticError,
        OverflowError,
        RecursionError,
        httpx.HTTPError,
    ) as exc:
        raise FeedError("Unavailable or invalid response") from exc
