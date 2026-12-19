"""Offline analysis of bounded GitHub evidence. Never import or execute repository code."""

import re
from pathlib import PurePosixPath
from typing import Any

from app.knowledge.embeddings import Local, encoder, settings
from app.knowledge.retrieval import span

Row = dict[str, Any]


def project_context(goal: str, history: list[tuple[str, Row]]) -> list[Row]:
    """Rank scoped snapshot evidence without adding copies to the personal library."""
    hits: list[Row] = []
    seen: set[str] = set()
    for i, (stamp, profile) in enumerate(history):
        for source, body in (
            ("README", profile["readme"]),
            ("Earlier analysis", "\n".join(profile["roadmap"])),
        ):
            if (source == "README") != (i == 0):
                continue
            quote, coverage = span(body, goal)
            if not quote or quote in seen or coverage < 0.5:
                continue
            seen.add(quote)
            hits.append(
                dict(source=source, snapshot=stamp, excerpt=quote, coverage=coverage)
            )
    return sorted(hits, key=lambda h: -h["coverage"])[:3]


SECRET = re.compile(
    r"(?i)(?:gh[pousr]_|github_pat_|sk-|AKIA|bearer\s+|(?:password|secret|token|api[_-]?key|authorization)\s*[:=]|-----BEGIN .*PRIVATE KEY|https?://\S+[@?]|\b[A-Za-z0-9_+/=-]{36,}\b)"
)


def clean(value: Any, limit: int = 160) -> str:
    line = " ".join(str(value or "").split())[:limit]
    return "[redacted]" if SECRET.search(line) else line


def classify(title: str, labels: list[str], others: list[Row], paths: list[str]) -> Row:
    # Nearest label prototype in the same normalized feature space as local RAG.
    classes = {
        "bug": "bug crash broken fails error failure regression fix timeout exception",
        "documentation": "docs documentation readme guide tutorial example typo",
        "feature": "feature support add request enhancement new improve",
    }
    q, *refs = Local().batch([" ".join([title, *labels]), *classes.values()])
    scores = {
        k: sum(a * b for a, b in zip(q, v, strict=True))
        for k, v in zip(classes, refs, strict=True)
    }
    kind = (
        max(scores, key=lambda k: scores[k]) if max(scores.values()) > 0 else "triage"
    )
    words = set(re.findall(r"[a-z0-9]{3,}", title.lower()))
    duplicates = []
    for prev in others:
        prior = set(re.findall(r"[a-z0-9]{3,}", prev["title"].lower()))
        if len(words & prior) >= 2 and len(words & prior) / len(words | prior) >= 0.6:
            duplicates.append(prev["number"])
    refs_found = [
        p for p in paths if words.intersection(re.findall(r"[a-z0-9]{3,}", p.lower()))
    ][:4]
    urgent = bool(
        re.search(
            r"\b(?:critical|urgent|blocker|data loss|p0)\b",
            (" ".join(labels) + " " + title).lower(),
        )
    )
    return dict(
        category=kind,
        priority="High" if urgent else "Medium" if kind == "bug" else "Normal",
        duplicates=duplicates,
        paths=refs_found,
        solution={
            "bug": "Reproduce the reported behavior in a failing regression test before changing the affected path.",
            "documentation": "Check the instructions against a clean setup and update the relevant example.",
            "feature": "Define acceptance criteria and cover the new behavior and fallback.",
            "triage": "Collect a reproducible example and identify the owning module.",
        }[kind],
    )


RULES = [
    (
        "Critical",
        r"""(?i)\b(?:password|api_key|private_key|secret)\s*[:=]\s*['"][^'"]{8,}""",
        "Possible embedded credential",
        "A literal is assigned to a sensitive field. Verify it is synthetic or move it into secret storage.",
    ),
    (
        "High",
        r"\b(?:eval|exec)\s*\(|shell\s*=\s*True",
        "Dynamic execution",
        "Review where inputs originate and prefer a fixed command or parser.",
    ),
    (
        "High",
        r"verify\s*=\s*False|rejectUnauthorized\s*:\s*false",
        "Transport verification disabled",
        "Check whether this runs outside a controlled test.",
    ),
    (
        "Medium",
        r"except(?: Exception)?:\s*pass|catch\s*\([^)]*\)\s*\{\s*\}",
        "Discarded exception",
        "An empty handler can hide failures. Return a safe error or record a reason.",
    ),
    (
        "Medium",
        r"\b(?:time\.sleep|readFileSync|execSync)\(",
        "Blocking work",
        "Check whether this call blocks an event loop or request thread.",
    ),
    (
        "Medium",
        r"\b(?:if|while)\s*\(?\w+\s*=\s*[^=>\s]",
        "Assignment in condition",
        "Check whether comparison was intended.",
    ),
    (
        "Low",
        r"\b(?:TODO|FIXME|NotImplementedError)\b",
        "Unfinished work",
        "Confirm this path is intentionally incomplete and track its acceptance test.",
    ),
    (
        "Low",
        r"(?:@(?:router|app)\.(?:get|post|put|patch|delete)\(|\bresponse_model\s*=)",
        "API contract change",
        "Check client compatibility, authorization and validation for this endpoint.",
    ),
]


CHECKLIST = {
    "authentication session login password refresh expiration": "Check expired and revoked sessions and verify account isolation.",
    "transaction database insert update migration rollback": "Verify rollback on partial failure and exercise concurrent updates.",
    "retry timeout network connection client request": "Check timeouts, duplicate requests and bounded retries.",
    "cache invalidation cached stale refresh": "Test stale reads after writes and scope cache keys by account.",
    "pagination cursor offset page limit": "Check empty pages, boundary records and stable ordering.",
}


def semantic_checks(lines: list[tuple[str, int, str]], pr: int) -> list[Row]:
    """Retrieve review questions for concrete added identifiers, never infer a defect from similarity."""
    if not lines:
        return []
    try:
        model = encoder(*settings())
        guides = model.batch(list(CHECKLIST))
        queries = [body for _, _, body in lines]
        vectors = [
            v for i in range(0, len(lines), 8) for v in model.batch(queries[i : i + 8])
        ]
    except Exception:
        return [
            dict(
                pr=pr,
                file=lines[0][0],
                line=None,
                severity="Informational",
                evidence="Review encoder unavailable",
                reason="Only static signals were checked. Verify the local embedding configuration.",
            )
        ]
    best: dict[str, tuple[float, Row]] = {}
    for (path, n, body), vector in zip(lines, vectors, strict=True):
        for (terms, reason), guide in zip(CHECKLIST.items(), guides, strict=True):
            match = sorted(set(terms.split()) & set(body.split()))
            if not match:
                continue
            score = sum(a * b for a, b in zip(vector, guide, strict=True))
            if score < 0.25 or (terms in best and best[terms][0] >= score):
                continue
            best[terms] = (
                score,
                dict(
                    pr=pr,
                    file=path,
                    line=n,
                    severity="Informational",
                    evidence="Review cue · " + ", ".join(match),
                    reason=reason,
                ),
            )
    return [item for _, item in sorted(best.values(), key=lambda pair: -pair[0])]


def review(files: list[Row], number: int) -> list[Row]:
    candidates: list[tuple[str, int, str]] = []
    findings: list[Row] = []
    code = []
    tests = False
    for f in files:
        path = clean(f["filename"], 220)
        if re.search(r"(?i)(?:^|[/_.-])(?:test|tests|spec|__tests__)", path):
            tests = True
        if f.get("status") == "removed":
            continue
        if PurePosixPath(path).suffix in {
            ".py",
            ".js",
            ".jsx",
            ".ts",
            ".tsx",
            ".go",
            ".java",
            ".rs",
        }:
            code.append(path)

        def flag(
            level: str,
            title: str,
            reason: str,
            line: int | None = None,
            path: str = path,
        ) -> None:
            findings.append(
                dict(
                    pr=number,
                    file=path,
                    line=line,
                    severity=level,
                    evidence=title,
                    reason=reason,
                )
            )

        if not f.get("patch"):
            flag(
                "Informational",
                "No patch supplied",
                "Binary or truncated changes require manual inspection.",
            )
            continue
        if f.get("additions", 0) > 350:
            flag(
                "Low",
                "Over 350 additions",
                "Consider splitting unrelated behavior for review.",
            )
        n = 0
        for row in f["patch"].splitlines()[:3000]:
            hunk = re.match(r"@@ -\d+(?:,\d+)? \+(\d+)", row)
            if hunk:
                n = int(hunk[1])
                continue
            if row.startswith("+") and n:
                if len(candidates) < 48 and not SECRET.search(row):
                    identifiers = " ".join(re.findall(r"[a-z]{3,}", row[1:250].lower()))
                    if any(
                        set(identifiers.split()) & set(terms.split())
                        for terms in CHECKLIST
                    ):
                        candidates.append((path, n, identifiers))
                for level, pattern, title, reason in RULES:
                    if re.search(pattern, row[1:1001]):
                        flag(level, title, reason, n)
                if len(findings) >= 60:
                    return findings[:60]
            if row.startswith(("+", " ")):
                n += 1
    if code and not tests:
        findings.append(
            dict(
                pr=number,
                file=code[0],
                line=None,
                severity="Informational",
                evidence="No test path among inspected files",
                reason="Check existing regression coverage. This does not measure test coverage.",
            )
        )
    return (findings + semantic_checks(candidates, number))[:60]


def analyze(
    paths: list[str],
    readme: str,
    languages: list[str],
    issues: list[Row],
    failed: int,
    manifest: str,
) -> Row:
    markers = {
        "Next.js": "next.config.",
        "FastAPI": "fastapi",
        "React": '"react"',
        "Django": "django",
        "Vue": '"vue"',
        "Docker": "dockerfile",
        "GitHub Actions": ".github/workflows/",
    }
    source = ("\n".join(paths) + "\n" + manifest).lower()
    stack = [k for k, v in markers.items() if v in source]
    modules = [
        x
        for x in (
            "backend",
            "frontend",
            "api",
            "src",
            "docs",
            "tests",
            "infra",
            "packages",
            "apps",
        )
        if x in paths
    ]
    gaps = [
        key
        for key, pattern in {
            "Setup": "install|setup|getting started|quick start",
            "Testing": "test|verification",
            "Architecture": "architecture|system design",
        }.items()
        if not re.search(pattern, readme, re.I)
    ]
    unfinished = [
        i["title"]
        for i in issues
        if re.search("TODO|incomplete|unfinished|missing", i["title"], re.I)
    ]
    roadmap = []
    if failed:
        roadmap.append(
            "Inspect the most recent failed workflow and confirm whether its branch recovered."
        )
    if issues:
        focus = min(
            issues, key=lambda x: {"High": 0, "Medium": 1, "Normal": 2}[x["priority"]]
        )
        roadmap.append(f"Triage #{focus['number']} · {focus['title']}")
    if gaps:
        roadmap.append("Check README coverage for " + ", ".join(gaps).lower() + ".")
    if not any("test" in p.lower() for p in paths):
        roadmap.append(
            "Locate the test suite and document a reproducible regression check."
        )
    roadmap.append(
        "Verify the documented setup from a clean checkout and record the result."
    )
    return dict(
        stack=stack,
        modules=modules,
        gaps=gaps,
        unfinished=unfinished,
        roadmap=roadmap,
        architecture=" · ".join(modules or languages)
        or "Insufficient structure evidence",
    )
