"""Evidence exercises, not official examination questions or official grades."""

import json
import random
import re
from datetime import date
from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import now
from app.gate.practice import evaluate
from app.models import FinanceExercise, FinancialRelease, StudyEntry

from .contracts import Json, Practice
from .evidence import interpretation, numbers, select_rows

WRITING = {
    "Essay": "Develop a balanced argument about the implications for India. Consider a counterargument.",
    "Precis": "Write a concise précis. Preserve the institution, timeline, qualifications and scope.",
    "Case study": "A bank must brief its risk committee on this item. Propose two checks and explain the trade-offs.",
    "Interview": "Explain this development to a non-specialist with a practical example and one caveat.",
    "Descriptive": "Describe the development, explain the transmission channel and discuss a limitation.",
}


def questions(x: Json, mode: str, rng: random.Random) -> list[Json]:
    title = x["title"]
    issuer = x["institution"]
    prompt = f"Which institution published “{title}”?"
    explanation = f"{issuer} · {x['published'] or x['revision']}. " + x["summary"][:420]
    if mode in WRITING:
        return [
            dict(
                prompt=title + " · " + WRITING[mode],
                options=[],
                solution=explanation + " " + interpretation(x),
            )
        ]
    result = []
    if mode == "MSQ":
        if not x["published"]:
            return []
        options = [
            (issuer, True),
            (x["published"], True),
            (next(v for v in ["SEBI", "IMF", "RBI"] if v != issuer), False),
            ("Publication date unknown", False),
        ]
        prompt = f"Select the publisher and publication date recorded for “{title}”."
        if len(x["points"]) >= 2:
            a, b = x["points"][:2]
            options = [
                (
                    f"{p['country']} · {p['name']} · {p['period']} · {Decimal(p['value']) + offset} {p['unit']}",
                    offset == 0,
                )
                for p in [a, b]
                for offset in (0, 1)
            ]
            prompt = f"Which two observations match “{title}”?"
            explanation += " " + numbers(x)
        rng.shuffle(options)
        return [
            dict(
                prompt=prompt,
                options=[k for k, _ in options],
                answer="".join("ABCD"[i] for i, (_, ok) in enumerate(options) if ok),
                solution=explanation,
            )
        ]

    def mcq(label: str, answer: str, others: list[str], solution: str) -> None:
        choices = [answer, *rng.sample([v for v in others if v != answer], 3)]
        rng.shuffle(choices)
        result.append(
            dict(
                prompt=label,
                options=choices,
                answer="ABCD"[choices.index(answer)],
                solution=solution,
            )
        )

    mcq(
        prompt,
        issuer,
        [
            "RBI",
            "SEBI",
            "World Bank",
            "IMF",
            "BIS",
            "Ministry of Finance",
            "NABARD",
            "ECB",
        ],
        explanation,
    )
    if x.get("provider") == "archive":
        if x["category"] == "FAQ":
            mcq(
                "Which distinction explains the two payment options at checkout?",
                "e₹ is central bank money and UPI is a payment mechanism",
                [
                    "UPI issues sovereign currency",
                    "Both are interest-bearing deposits",
                    "e₹ is the messaging layer for UPI",
                ],
                explanation,
            )
        if x["category"] == "Directions":
            mcq(
                "Which requirement concerns cash balances held with RBI?",
                "CRR",
                ["SLR", "Bank rate", "MSF"],
                "Cash reserve ratio concerns cash held with RBI. SLR covers specified liquid assets. The two rates in the other options are policy instruments. "
                + explanation,
            )
        if x["category"] == "Union Budget":
            mcq(
                "Which mechanism does this Budget summary associate with invoice financing?",
                "TReDS",
                ["CRR", "MSF", "SLR"],
                "TReDS allows businesses to raise funds against receivables. Reserve ratios and a central bank borrowing facility serve different purposes. "
                + explanation,
            )
        if x["category"] == "World Economic Outlook":
            mcq(
                "How should India be compared with the other countries in this table?",
                "Use the calendar-year projection in the India footnote",
                [
                    "Compare a fiscal quarter with a calendar year",
                    "Translate each percentage using exchange rates",
                    "Treat projections as final national accounts",
                ],
                "Use a consistent reference period and the same release vintage. Table 1.1 footnote 4 supplies the aligned India projection. "
                + explanation,
            )
        if x["category"] == "Government scheme":
            mcq(
                "Which additional measure would best test whether account access translates into use?",
                "Share of accounts with recent customer transactions",
                [
                    "Total accounts again",
                    "Number of accounts at launch",
                    "The policy repo rate",
                ],
                "Opening an account measures access. Transaction activity would add evidence about usage. "
                + explanation,
            )
    for p in x["points"][:12]:
        v = Decimal(p["value"])

        def fmt(a: Decimal, unit: str = p["unit"]) -> str:
            return f"{a.normalize():f} {unit}"

        mcq(
            f"According to “{title}”, what was the {p['status'].lower()} value for {p['country']} · {p['name']} · {p['period']}?",
            fmt(v),
            [
                fmt(v + d)
                for d in [
                    Decimal("0.25"),
                    Decimal("0.5"),
                    Decimal("-0.25"),
                    Decimal("-0.5"),
                ]
            ],
            f"The source records {fmt(v)} for {p['period']}. Check the unit and {p['status'].lower()} status. "
            + explanation,
        )
    if x["published"]:
        day = date.fromisoformat(x["published"])
        mcq(
            f"When was “{title}” published?",
            str(day),
            [
                str(date.fromordinal(day.toordinal() - n))
                for n in [1, 7, 14]
                if day.toordinal() > n
            ]
            if day.toordinal() > 14
            else ["Unknown", "Earlier", "Later"],
            explanation + " Publication and effective dates can differ.",
        )
    return result


def writing(x: Json, answer: str) -> dict[str, str]:
    tokens = re.findall(r"\b\w+\b", answer.lower())
    terms = {
        w
        for w in re.findall(r"\b[a-z]{4,}\b", (x["title"] + " " + x["summary"]).lower())
        if w not in {"this", "that", "with", "from", "were", "their", "have"}
    }
    overlap = sorted(terms.intersection(tokens))

    def figures(s: str) -> set[str]:
        return set(re.findall(r"(?<!\w)[+-]?\d+(?:\.\d+)?%?", s))

    cited = figures(
        x["summary"] + " " + numbers(x).replace(" %", "%") + " " + str(x["published"])
    )
    unknown = figures(answer) - cited
    paragraphs = [s for s in answer.splitlines() if s.strip()]
    longest = max(len(s.split()) for s in re.split(r"[.!?]", answer))
    return {
        "Relevance": "Matched terms · " + ", ".join(overlap[:6])
        if overlap
        else "Name the institution and address the specific development.",
        "Factual accuracy": "Check these unsupported figures against the source · "
        + ", ".join(sorted(unknown)[:8])
        if unknown
        else "No unmatched figures detected. Check units, dates and causal claims manually.",
        "Structure": "Distinct sections present."
        if len(paragraphs) >= 3
        else "Separate the context, mechanism and conclusion.",
        "Reasoning": "Causal language detected. Verify the direction of the effect."
        if re.search("because|therefore|leads to|results in|through", answer, re.I)
        else "Explain why the change affects a bank or household.",
        "Examples and data": "Check each example against the original."
        if figures(answer) or "example" in tokens
        else "Add a concrete example with a time period.",
        "Clarity": f"{len(tokens)} words. "
        + (
            "Break up sentences longer than 35 words."
            if longest > 35
            else "Keep terminology precise and define abbreviations."
        ),
        "Conclusion": "Check the closing qualification."
        if re.search("overall|conclu|therefore|in sum|on balance", paragraphs[-1], re.I)
        else "Close with a supported implication and a limitation.",
    }


def create(db: Session, owner: UUID, req: Practice, rows: list[Json], day: date) -> int:
    pool = select_rows(rows, day, "weekly" if req.weekly else "", req.topic)
    rng = random.SystemRandom()
    if req.release_id:
        pool = [x for x in pool if x["id"] == str(req.release_id)]
    if req.mode in ("MSQ", "MCQ"):
        pool = [x for x in pool if x["provider"] != "manual"]
    rng.shuffle(pool)
    candidates: dict[str, tuple[Json, Json]] = {}
    for x in pool:
        for q in questions(x, req.mode, rng):
            candidates.setdefault(q["prompt"], (x, q))
        if len(candidates) >= 60:
            break
    if len(candidates) < req.count:
        raise HTTPException(
            422,
            f"{len(candidates)} distinct questions available. Reduce the count or load more dated publisher material.",
        )
    for x, q in rng.sample(list(candidates.values()), req.count):
        db.add(
            FinanceExercise(
                owner_id=owner,
                release_id=UUID(x["id"]),
                payload=json.dumps(dict(mode=req.mode, **q)),
            )
        )
    return req.count


def submit(db: Session, owner: UUID, key: UUID, answer: str, day: date) -> None:
    item = db.scalar(
        select(FinanceExercise)
        .where(FinanceExercise.id == key, FinanceExercise.owner_id == owner)
        .with_for_update()
    )
    if not item:
        raise HTTPException(404, "Exercise missing.")
    if item.finished:
        raise HTTPException(409, "Already submitted.")
    source = db.scalars(
        select(FinancialRelease).where(
            FinancialRelease.id == item.release_id, FinancialRelease.owner_id == owner
        )
    ).one()
    x = json.loads(source.content)
    q = json.loads(item.payload)
    if not answer.strip():
        raise HTTPException(422, "Provide an answer.")
    if q["options"]:
        q["outcome"] = evaluate({**q, "kind": q["mode"], "marks": 1}, answer, False)[0]
    else:
        q["feedback"] = writing(x, answer)
    q["response"] = answer
    item.payload = json.dumps(q)
    item.finished = now()
    db.add(
        StudyEntry(
            owner_id=owner,
            subject="RBI · " + x["topic"],
            title=q["mode"] + " · " + x["title"][:140],
            kind="Study",
            day=day,
            completed=True,
            minutes=0,
            questions=int(bool(q["options"])),
            correct=int(q.get("outcome") == "Correct"),
        )
    )


def history(db: Session, owner: UUID) -> list[Json]:
    result = []
    for item in db.scalars(
        select(FinanceExercise)
        .where(FinanceExercise.owner_id == owner)
        .order_by(FinanceExercise.created_at.desc(), FinanceExercise.id)
    ):
        q = json.loads(item.payload)
        if not item.finished:
            q.pop("answer", None)
            q.pop("solution")
        result.append(
            dict(**q, id=item.id, release_id=item.release_id, finished=item.finished)
        )
    return result
