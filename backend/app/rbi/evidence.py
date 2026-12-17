"""Owner-local evidence ledger, comparisons and source-grounded summaries."""

import hashlib
import json
import re
from datetime import date, timedelta
from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.career.sources import canonical
from app.models import FinancialRelease

from .contracts import Json, Preferences, Publication

GUIDE = {
    "Monetary policy": (
        "Policy transmission",
        "A higher policy rate may raise funding costs and variable loan payments. Deposit pricing may adjust later. Compare loan reset dates, liquidity and demand before inferring the effect on growth.",
    ),
    "Banking": (
        "Intermediation",
        "A higher CRR can tie up more cash with RBI. SLR concerns eligible liquid assets. Compare credit availability and bank margins before assuming a lending response.",
    ),
    "Economy": (
        "Growth and development",
        "Separate the reference period from release day. Check whether revisions, base effects or price changes alter the interpretation for households and banks.",
    ),
    "Government": (
        "Fiscal policy",
        "Distinguish proposals from enacted measures. Trace funding, eligible recipients and the possible effects on inclusion, borrowing and bank credit.",
    ),
    "Global finance": (
        "External sector",
        "For India, test the export demand, capital flow and imported inflation channels. A global projection alone cannot establish the domestic effect.",
    ),
    "Fintech": (
        "Payment systems",
        "Compare who issues the money with who processes the payment. Examine convenience, fraud exposure, operational resilience and access for underserved users.",
    ),
    "Regulation": (
        "Financial markets",
        "Check scope, exemptions and commencement before assessing compliance costs. Compare implementation risk with customer protection.",
    ),
}


def fingerprint(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def ingest(db: Session, owner: UUID, provider: str, items: list[Publication]) -> Json:
    # Caller holds the owner state lock. A supplied record cannot supersede an adapter's evidence.
    existing: dict[str, str] = {}
    latest: dict[str, FinancialRelease] = {}
    scope = (
        "manual"
        if provider == "manual"
        else "archive"
        if provider == "archive"
        else "feed"
    )

    def keys(p: Publication) -> list[str]:
        result = [canonical(p.url)]
        if p.identifier:
            result.append(
                p.institution.casefold() + "|" + p.identifier.strip().casefold()
            )
        return result

    for old in db.scalars(
        select(FinancialRelease)
        .where(FinancialRelease.owner_id == owner)
        .order_by(FinancialRelease.created_at, FinancialRelease.version)
    ):
        if (old.provider if old.provider in ("manual", "archive") else "feed") == scope:
            for k in keys(Publication.model_validate_json(old.content)):
                existing[k] = old.identity
            latest[old.identity] = old
    count = updated = 0
    seen = set()
    for item in items:
        aliases = keys(item)
        candidates = {existing[a] for a in aliases if a in existing}
        if len(candidates) > 1:
            raise HTTPException(
                409, "URL and document identifier belong to different records."
            )
        identity = next(iter(candidates), fingerprint(scope + aliases[0]))
        previous = latest.get(identity)
        fields = item.model_dump(mode="json")
        fields["url"] = aliases[0]
        digest = fingerprint(json.dumps(fields, sort_keys=True))
        if digest in seen or (previous and previous.digest == digest):
            continue
        seen.add(digest)
        row = FinancialRelease(
            owner_id=owner,
            identity=identity,
            digest=digest,
            provider=provider,
            content=item.model_dump_json(),
            published=item.published,
            version=previous.version + 1 if previous else 1,
        )
        db.add(row)
        if previous:
            updated += 1
        else:
            count += 1
        for a in aliases:
            existing[a] = identity
        latest[identity] = row
    db.flush()
    return {
        "added": count,
        "updated": updated,
        "unchanged": len(items) - count - updated,
    }


def records(db: Session, owner: UUID) -> list[Json]:
    rows = db.scalars(
        select(FinancialRelease)
        .where(FinancialRelease.owner_id == owner)
        .order_by(
            FinancialRelease.published.desc().nulls_last(),
            FinancialRelease.created_at.desc(),
            FinancialRelease.version.desc(),
        )
    )
    values = []
    versions: dict[str, list[Json]] = {}
    for row in rows:
        item = Publication.model_validate_json(row.content).model_dump(mode="json")
        if row.provider != "manual":
            item["source_class"] = "Primary"
        item.update(
            id=str(row.id),
            identity=row.identity,
            version=row.version,
            retrieved=row.created_at.isoformat(),
            provider=row.provider,
            origin={"manual": "Unverified import", "archive": "Reviewed summary"}.get(
                row.provider, "Publisher feed"
            ),
            analysis=interpretation(item),
            current=False,
            changes=[],
        )
        versions.setdefault(row.identity, []).append(item)
        values.append(item)
    for history in versions.values():
        history.sort(key=lambda x: x["version"])
        history[-1]["current"] = True
        for prior, current in zip(history, history[1:], strict=False):
            current["changes"] = [
                k for k in Publication.model_fields if prior[k] != current[k]
            ]
            previous_points = {
                (p["name"], p["country"], p["period"], p["unit"]): p["value"]
                for p in prior["points"]
            }
            for p in current["points"]:
                before = previous_points.get(
                    (p["name"], p["country"], p["period"], p["unit"])
                )
                if before is not None and Decimal(before) != Decimal(p["value"]):
                    current["changes"].append(
                        f"{p['country']} {p['name']} {p['period']} · {before} → {p['value']} {p['unit']}"
                    )
    return values


def priority(x: Json, day: date, lead: int = 7) -> str:
    if x["deadline"] and str(day) <= x["deadline"] <= str(day + timedelta(days=lead)):
        return "Deadline · " + str(x["deadline"])
    if x["effective"] and str(day) <= x["effective"] <= str(day + timedelta(days=lead)):
        return "Effective · " + str(x["effective"])
    if x["event"] and str(day) < x["event"] <= str(day + timedelta(days=lead)):
        return "Upcoming · " + str(x["event"])
    if x["version"] > 1 and x["retrieved"][:10] >= str(day - timedelta(days=1)):
        return "Updated record"
    if not x["published"] or not str(day - timedelta(days=6)) <= x["published"] <= str(
        day
    ):
        return ""
    title = (x["category"] + " " + x["title"]).lower()
    if (
        re.search(
            "circular|master direction|mpc|monetary policy|budget|economic survey|world economic outlook|financial stability|breach|cyber|fraud|inflation|gdp|global economic prospects",
            title,
        )
        or x["points"]
    ):
        return "Priority release"
    return "Published today" if x["published"] == str(day) else ""


def alerts(rows: list[Json], day: date, prefs: Preferences) -> list[Json]:
    return [
        {"title": x["title"], "reason": reason, "id": x["id"], "origin": x["origin"]}
        for x in rows
        if x["current"]
        and x["topic"] in prefs.alerts
        and (reason := priority(x, day, prefs.lead))
    ]


def series(rows: list[Json]) -> list[Json]:
    groups: dict[tuple[str, ...], dict[str, Json]] = {}
    for x in rows:
        if not x["current"]:
            continue
        for p in x["points"]:
            forecast = p["status"] in ("Forecast", "Estimate")
            key = (
                p["name"],
                p["country"],
                p["frequency"],
                p["unit"],
                x["institution"],
                x["origin"],
                "Projection" if forecast else "Observation",
                "Fiscal" if p["period"].startswith("FY") else "",
            )
            sample = {
                **p,
                "release": x["id"],
                "published": x["published"],
                "url": x["url"],
                "revision": x["revision"],
            }
            groups.setdefault(key, {}).setdefault(p["period"], sample)
    result = []
    for k, bucket in sorted(groups.items()):
        ordered = [bucket[s] for s in sorted(bucket)]
        delta = (
            Decimal(ordered[-1]["value"]) - Decimal(ordered[-2]["value"])
            if len(ordered) > 1
            else None
        )
        result.append(
            dict(
                name=k[0],
                country=k[1],
                frequency=k[2],
                unit=k[3],
                institution=k[4],
                origin=k[5],
                kind=k[6],
                basis=k[7],
                points=ordered,
                delta=str(delta) if delta is not None else None,
            )
        )
    return result


def conflicts(rows: list[Json]) -> list[str]:
    values: dict[tuple[str, ...], list[tuple[Decimal, int]]] = {}
    for i, x in enumerate(rows, 1):
        for p in x["points"]:
            key = (
                p["name"],
                p["country"],
                p["period"],
                p["frequency"],
                p["unit"],
                "projection"
                if p["status"] in ("Forecast", "Estimate")
                else "observation",
            )
            values.setdefault(key, []).append((Decimal(p["value"]), i))
    return [
        " · ".join(key)
        + " differs across "
        + ", ".join(f"[{i}]" for _, i in pairs)
        + ". Check vintage, scope and methodology."
        for key, pairs in values.items()
        if len(set(v for v, _ in pairs)) > 1
    ]


def window(day: date, period: str) -> date:
    if period == "weekly":
        return day - timedelta(days=6)
    return day.replace(day=1) if period == "monthly" else day


def select_rows(
    rows: list[Json], day: date, period: str = "", topic: str | None = None
) -> list[Json]:
    return [
        x
        for x in rows
        if x["current"]
        and (not topic or x["topic"] == topic)
        and (
            not period
            or x["published"]
            and str(window(day, period)) <= x["published"] <= str(day)
        )
    ]


def numbers(x: Json) -> str:
    return ", ".join(
        f"{p['country']} {p['name']} {p['value']} {p['unit']} ({p['period']}, {p['status']})"
        for p in x["points"][:12]
    )


def relevant(rows: list[Json], query: str) -> list[Json]:
    terms = set(re.findall(r"[a-z]{3,}", query.lower())) - set(
        "the what this that explain for show weekly monthly daily news latest month today week give from developments compare research summarize prepare grade current affairs changed about major finance india banking with economic".split()
    )

    def score(x: Json) -> int:
        text = " ".join(
            [
                x[k]
                for k in (
                    "title",
                    "topic",
                    "institution",
                    "summary",
                    "tags",
                    "category",
                )
            ]
            + [numbers(x)]
        ).lower()
        return sum(t in text for t in terms)

    return sorted(rows, key=lambda x: (x["provider"] == "manual", -score(x)))


def interpretation(x: Json) -> str:
    context = (x["title"] + " " + x["summary"]).lower()
    for pattern, note in [
        (
            r"\bcrr\b|cash reserve",
            "A CRR reduction could free reserves, but lending still depends on capital, credit demand and risk. Test the opposite channel for an increase.",
        ),
        (
            r"\bupi\b|cbdc|digital rupee",
            "At checkout, separate the payment instruction from the issuer of the balance. For a failed payment, ask which ledger changed and who can resolve the dispute.",
        ),
        (
            r"jan dhan|financial inclusion",
            "Account openings measure access. Compare active use, affordability and fraud complaints before concluding that households benefit.",
        ),
        (
            r"\bnpa\b|asset quality",
            "A falling bad-loan ratio could reflect recoveries, write-offs or faster growth of the loan book. Check both numerator and denominator before inferring safer lending.",
        ),
        (
            r"treds|invoice financing",
            "Earlier payment may reduce a small supplier’s working capital needs. Compare discount charges and buyer default risk with a bank credit line.",
        ),
        (
            r"cyber|fraud",
            "Distinguish an incident from a warning. Review transaction monitoring, customer recourse and business continuity before drawing conclusions about systemic risk.",
        ),
        (
            r"government securities|bond yield",
            "Higher yields can lower the value of existing fixed-rate holdings. Look at maturity, hedges and accounting treatment before estimating any loss.",
        ),
        (
            r"\bcpi\b|consumer prices",
            "A year-on-year change may reflect last year's base. Compare food and other components before attributing a change to persistent demand.",
        ),
    ]:
        if re.search(pattern, context):
            return note
    return GUIDE[x["topic"]][1]


def comparisons(
    rows: list[Json], name: str | None = None, include_single: bool = False
) -> list[str]:
    refs = {x["id"]: i for i, x in enumerate(rows, 1)}
    lines = []
    for group in series(rows):
        if name and name != group["name"]:
            continue
        if not include_single and group["delta"] is None:
            continue
        unit = "pp" if group["unit"] == "%" else group["unit"]
        delta = (
            f" · change {group['delta']} {unit}" if group["delta"] is not None else ""
        )
        lines.append(
            f"{group['institution']} · {group['country']} · {group['name']} · {group['frequency']} {group['basis']} · "
            + " → ".join(
                f"{p['period']} {p['value']} {p['unit']} {p['status']} [{refs[p['release']]}]"
                for p in group["points"][-2:]
            )
            + delta
        )
    return lines


def digest(question: str, rows: list[Json], day: date, period: str) -> str:
    lines = [
        question,
        f"Publication window · {window(day, period)} to {day} · {len(rows)} matching records",
    ]
    for topic in dict.fromkeys(x["topic"] for x in rows):
        indices = [i for i, x in enumerate(rows, 1) if x["topic"] == topic]
        first = indices[0]
        lines.append(f"{topic} · {len(indices)} · {rows[first - 1]['title']} [{first}]")
    lines.extend(comparisons(rows)[:10])
    by_class = {
        label: [f"[{i}]" for i, x in enumerate(rows, 1) if x["source_class"] == label]
        for label in ("Primary", "Secondary", "Unknown")
    }
    for label, refs in by_class.items():
        if refs:
            lines.append(label + " · " + ", ".join(refs))
    if not (by_class["Primary"] and by_class["Secondary"]):
        lines.append("No primary and secondary pair available for cross-checking.")
    lines.append("Source classification for imports is supplied by the reader.")
    for i, x in enumerate(rows, 1):
        lines.extend(
            [
                f"[{i}] {x['title']} · {x['institution']} · {x['origin']} · published {x['published']} · recorded {x['retrieved'][:10]} · {x['section']} · v{x['version']}",
                x["url"],
                x["summary"][:450],
            ]
        )
        for k in (
            "effective",
            "deadline",
            "event",
            "reference",
            "revision",
            "rationale",
            "affected",
            "provisions",
        ):
            if x[k]:
                lines.append(k.title() + " · " + x[k])
        if x["changes"]:
            lines.append("Changes · " + ", ".join(x["changes"][:8]))
        if x["points"]:
            lines.append(numbers(x))
        lines.append(f"NEXUS analysis [{i}] · " + interpretation(x))
    lines += conflicts(rows)
    lines += [
        "Study priority · "
        + GUIDE[rows[0]["topic"]][0]
        + " [1]. Explain the likely impact on a bank and identify one missing piece of evidence.",
        "Limits · Selected dated records only. Imported claims need independent confirmation. Feed headlines can omit scope and amendments. Projections are uncertain. Check the originals.",
    ]
    return "\n".join(lines)
