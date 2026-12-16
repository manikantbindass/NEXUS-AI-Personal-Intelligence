"""Original practice prompts. Reference concepts support coaching, not grading credentials."""

import re

from app.models import Bookmark, Opportunity

from .contracts import Candidate, Json
from .documents import detect

# topic, trigger, prompt, key concepts, worked example, follow-up, reading
BANK = [
    (
        "Programming",
        "",
        "How would you return the first duplicate in an array without sorting it?",
        "set,linear,space",
        "I would scan left to right with a set. Return the first value already present. Expected time is linear and extra space is linear. Test an empty input and repeated zero.",
        "What if memory is limited?",
        "https://docs.python.org/3/tutorial/datastructures.html#sets",
    ),
    (
        "JavaScript",
        "javascript|typescript|frontend|react|node",
        "What happens when a promise callback and a zero-delay timer compete?",
        "microtask,queue,stack",
        "After the current stack clears, promise reactions run in the microtask queue before the next timer task. I would trace a tiny example in the console.",
        "How can microtasks delay rendering?",
        "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Event_loop",
    ),
    (
        "React",
        "react|front.?end|next.js",
        "How would you prevent stale search results when a query changes?",
        "cleanup,request,state",
        "I would cancel the obsolete request in the effect cleanup and guard state updates with a request ID. Test delayed and reordered responses.",
        "When would you debounce?",
        "https://react.dev/reference/react/useEffect",
    ),
    (
        "Java",
        "\\bjava\\b|spring|backend",
        "Why can a mutable key break a Java HashMap lookup?",
        "hashcode,equals,immutable",
        "A changed hashCode may select another bucket. I would keep key fields immutable and ensure equals and hashCode use the same fields.",
        "How would you test collisions?",
        "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html",
    ),
    (
        "API",
        "api|rest|backend|full.?stack|node|python",
        "How should a service handle a retried booking request?",
        "idempotency,transaction,unique",
        "Use an idempotency key scoped to the caller. In one transaction enforce a unique constraint and store the result. Return the stored result on retries with identical input.",
        "What if the same key carries a different body?",
        "https://developer.mozilla.org/en-US/docs/Glossary/Idempotent",
    ),
    (
        "Databases",
        "sql|database|backend|full.?stack|data|api",
        "How would you investigate a slow filter by customer and date?",
        "index,plan,write",
        "Inspect the query plan, measure rows scanned and try a composite index on customer then date. Compare latency and write overhead on representative data.",
        "When is a sequential scan better?",
        "https://www.postgresql.org/docs/current/using-explain.html",
    ),
    (
        "AI and RAG",
        "\\bai\\b|rag|llm|vector|machine learning",
        "How would you diagnose unsupported answers in a retrieval system?",
        "retrieval,recall,grounding",
        "Measure retrieval recall on labeled queries first. Then test answer grounding against the retrieved passages, include citations and abstain when evidence is insufficient.",
        "How would you handle conflicting sources?",
        "https://www.elastic.co/guide/en/elasticsearch/reference/current/knn-search.html",
    ),
    (
        "Blockchain",
        "blockchain|solidity|web3",
        "How would you present a transaction that could still be reorganized?",
        "finality,pending,block",
        "Show pending until the block meets the network's finality policy. Track its hash and reconcile the receipt if the canonical chain changes.",
        "How would you surface a reverted transaction?",
        "https://ethereum.org/en/developers/docs/transactions/",
    ),
    (
        "Identity",
        "iam|okta|security|compliance|sso",
        "How would you review access after an internal team transfer?",
        "least privilege,review,audit",
        "Compare approved roles to current grants, review exceptions with the owner and remove obsolete access through the approved process. Keep an audit trail and check least privilege.",
        "Which evidence would support a later review?",
        "https://csrc.nist.gov/glossary/term/least_privilege",
    ),
    (
        "System design",
        "",
        "Design a small appointment scheduler for a campus team.",
        "constraint,time zone,conflict",
        "Start with one API and a relational store. Save UTC instants plus the display time zone. Prevent a conflict with a database constraint. Test simultaneous bookings before adding scale.",
        "How would you deliver reminders reliably?",
        "https://www.postgresql.org/docs/current/rangetypes.html",
    ),
    (
        "Troubleshooting",
        "",
        "Latency doubled after a release. What would you check first?",
        "latency,metrics,rollback",
        "Compare latency percentiles and error metrics by release. Scope impact and use a safe rollback if service is impaired. Verify recovery before isolating the regression.",
        "How would you prevent recurrence?",
        "https://sre.google/sre-book/monitoring-distributed-systems/",
    ),
    (
        "Behavioral",
        "",
        "Describe a disagreement about a project decision.",
        "situation,action,result",
        "Example structure only: Situation — a design choice. Action — compare alternatives against a shared goal. Result — explain the actual outcome and what you learned.",
        "What would you do differently?",
        "https://careercenter.umich.edu/content/interviewing-resources",
    ),
    (
        "HR",
        "",
        "Why this role, and what do you hope to learn?",
        "role,evidence,learn",
        "I would cite one responsibility from the role, connect it to genuine project evidence and name a skill I aim to learn. Replace this outline with your own facts.",
        "How would you measure progress in month one?",
        "https://careercenter.umich.edu/content/interviews-ready-or-not",
    ),
]


def bank(job: Opportunity) -> list[Json]:
    text = (
        job.title
        + " "
        + job.skills
        + " "
        + str((job.listing or {}).get("description") or job.description)
    )
    result = []
    for name, pattern, prompt, concepts, example, follow, link in BANK:
        if pattern and not re.search(pattern, text, re.I):
            continue
        human = name in ("HR", "Behavioral")
        result.append(
            dict(
                key=name,
                question=prompt,
                why=f"Practice for {job.title} · explain {name.lower()} decisions under follow-up.",
                evaluates=concepts,
                framework="Situation → task → action → actual result"
                if human
                else "Clarify constraints → explain mechanism → compare trade-offs → test",
                example=example,
                follow=follow,
                resource=link,
            )
        )
    return result


CHECKS = {
    "Programming": (
        r"(?:constant|o\(1\)) (?:extra )?space",
        "A set can hold every distinct value. Explain its worst-case memory use.",
    ),
    "JavaScript": (
        r"timer (?:always )?(?:runs|fires) before (?:the )?promise",
        "Check microtask ordering for an already resolved promise.",
    ),
    "API": (
        r"\bpost (?:is|requests are) (?:always |automatically )?idempotent",
        "POST alone does not prevent duplicate bookings. Explain the retry key.",
    ),
    "Databases": (
        r"index(?:es)? (?:have|has|add|adds) no write (?:cost|overhead)",
        "Account for index updates on writes.",
    ),
    "AI and RAG": (
        r"rag (?:always )?(?:prevents|eliminates) hallucinations",
        "Retrieval cannot guarantee grounding. Explain how you measure unsupported answers.",
    ),
}


def evaluate(question: Json, answer: str) -> Json:
    text = answer.casefold()
    keywords = question["evaluates"].split(",")
    missing = [k for k in keywords if k not in text]
    check = CHECKS.get(question["key"])
    accuracy = "Review against the example. Concept mentions alone cannot establish correctness."
    if check and re.search(check[0], text):
        accuracy = "Possible misconception · " + check[1]
    return dict(
        topic=question["key"],
        answer=answer,
        question=question["question"],
        accuracy=accuracy,
        coverage=f"{len(keywords) - len(missing)}/{len(keywords)} concepts mentioned",
        clarity="Concise length"
        if 20 <= len(text.split()) <= 180
        else "Aim for 20–180 words",
        structure="Sequence detected"
        if re.search(r"\b(first|then|finally|situation|result)\b", text)
        else "Order the steps explicitly",
        reasoning="Evidence or trade-off mentioned"
        if re.search("because|trade.off|test|measure|example|result", text)
        else "Explain a trade-off or verification step",
        communication="Multiple sentences"
        if len(re.findall(r"[.!?]", text)) >= 2
        else "Break the answer into short sentences",
        review=missing,
        resource=question["resource"],
    )


def prepare(job: Opportunity, c: Candidate, match: Json, refs: list[Bookmark]) -> Json:
    aligned = ", ".join(match["matched"])
    intro = f"I am interested in the {job.title} position at {job.company}."
    summary = "\n".join(
        v for v in (c.summary, ("Relevant skills · " + aligned if aligned else "")) if v
    )
    if summary:
        summary = f"Targeting {job.title} at {job.company}.\n" + summary
    projects = sorted(
        c.projects.splitlines(),
        key=lambda line: (
            -len(set(s.lower() for s in detect(line)) & set(match["matched"]))
        ),
    )
    tailored = "\n\n".join(
        [f"Target role · {job.title}", summary]
        + [
            k.title() + "\n" + v
            for k, v in (
                ("Skills", c.skills),
                ("Projects", "\n".join(projects)),
                ("Experience", c.experience),
                ("Internships", c.internships),
                ("Education", c.education),
                ("Certifications", c.certifications),
                ("Achievements", c.achievements),
            )
            if v
        ]
    )
    company = job.company.casefold().removesuffix(" careers")
    references = [
        dict(
            title=r.title,
            url=r.url,
            date=r.published,
            source=r.source,
            notes=r.notes[:700],
            kind=r.kind,
        )
        for r in refs
        if r.url and company in (r.title + " " + r.source + " " + r.tags).casefold()
    ]
    lines = [
        s.strip()[:400]
        for s in re.split(
            r"\n|(?<=\.)\s+",
            str((job.listing or {}).get("description") or job.description),
        )
        if s.strip()
    ]
    research = {}
    for field, pattern in {
        "Overview": "about us|our mission|we are|founded",
        "Products and services": "product|platform|service",
        "Hiring process": "interview process|hiring process|selection process|interview stages",
        "Working environment": "remote|hybrid|on.site|team culture",
        "Technology": "tech stack|we use|our stack",
        "Announcements": r"\b(?:announced|launched|released|raised funding)\b",
    }.items():
        research[field] = next(
            (line for line in lines if re.search(pattern, line, re.I)),
            "No evidence in the listing",
        )
    return dict(
        summary=summary or "Add a reviewed summary or demonstrated skills first.",
        resume=tailored,
        cover=f"Dear {job.company} hiring team,\n\n{intro}\n\n{summary}\n\nI would welcome the opportunity to discuss the team's priorities and the role.\n\nBest regards,\n[Your name]",
        subject=f"Interest in {job.title}"[:180],
        body=f"Hello,\n\n{intro} Could you confirm the application process and timeline?\n\nThank you,\n[Your name]",
        checklist=[
            "Check eligibility, location and closing date at the original URL.",
            "Verify every resume line and replace placeholders.",
            "Add an actual project outcome where you have evidence.",
            "Apply manually and record the date.",
        ],
        advice=[
            "Lead with " + (aligned or "a relevant documented project"),
            "Check gaps before claiming proficiency · "
            + (", ".join(match["missing"]) or "no listed gaps"),
            "Keep verified dates and employer names unchanged.",
        ],
        study=[
            "Day 1 · Review " + (", ".join(match["missing"][:4]) or job.title),
            "Day 2 · Walk through one real project and a design trade-off.",
            "Day 3 · Rehearse technical and behavioral questions. Revisit weak concepts.",
        ],
        research=research,
        references=references,
        questions=bank(job),
    )
