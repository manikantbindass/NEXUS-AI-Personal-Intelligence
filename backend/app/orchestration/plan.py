"""Only server code builds plans. Neither retrieved content nor a model supplies tools."""

import re
from enum import StrEnum
from typing import Literal
from uuid import UUID

from pydantic import Field

from app.gate.contracts import Start
from app.rbi.contracts import Practice
from app.schemas import Input


class AgentKey(StrEnum):
    career = "career"
    gate = "gate"
    rbi = "rbi"
    developer = "developer"
    email = "email"
    research = "research"
    productivity = "productivity"


class Routing(Input):
    agents: list[AgentKey] = Field(max_length=7)


class Evidence(Input):
    document_id: UUID | None = None
    record_id: UUID
    label: str
    url: str = ""
    published: str = ""


class Result(Input):
    finance: Practice | None = None
    practice: Start | None = None
    event: dict[str, str] | None = None
    summary: str = Field(min_length=1, max_length=6000)
    sources: list[Evidence] = Field(default_factory=list, max_length=10)


class TaskInput(Input):
    instruction: str = Field(min_length=1, max_length=3000)
    prior: dict[str, Result] = Field(default_factory=dict)


class Capability(Input):
    agent: AgentKey
    description: str
    permission: str
    available: bool = True


def capability(
    agent: AgentKey, description: str, permission: str, available: bool = True
) -> Capability:
    return Capability(
        agent=agent, description=description, permission=permission, available=available
    )


A = AgentKey
TOOLS = {
    "research.knowledge": capability(
        A.research, "Find cited passages in private uploads", "own:knowledge"
    ),
    "career.mail": capability(
        A.career, "Review extracted job evidence from Gmail", "plan:read"
    ),
    "career.list": capability(
        A.career, "Find matching saved opportunities", "own:jobs"
    ),
    "career.rank": capability(
        A.career, "Compare saved skills with job requirements", "own:skills"
    ),
    "career.strategy": capability(
        A.career, "Prepare an application strategy", "plan:read"
    ),
    "career.resume": capability(
        A.career, "Check the reviewed resume for missing evidence", "own:resume"
    ),
    "career.practice": capability(
        A.career, "Prepare job-specific practice questions", "own:jobs"
    ),
    "gate.plan": capability(
        A.gate, "Build a study plan using your target and weak topics", "own:study"
    ),
    "rbi.sources": capability(
        A.rbi,
        "Compare dated financial evidence and prepare Grade B exercises",
        "own:references",
    ),
    "developer.review": capability(
        A.developer,
        "Review saved repository snapshots, portfolio progress and tasks",
        "own:projects",
    ),
    "email.summary": capability(A.email, "Search synced Gmail summaries", "own:mail"),
    "email.draft": capability(A.email, "Suggest local responses", "own:mail"),
    "career.interview": capability(A.career, "Analyze interview evidence", "plan:read"),
    "productivity.calendar": capability(
        A.productivity, "Read primary calendar and find slots", "own:calendar"
    ),
    "productivity.event": capability(
        A.productivity, "Prepare an event for review", "own:calendar"
    ),
    "research.search": capability(
        A.research, "Search saved references by topic", "own:references"
    ),
    "research.companies": capability(
        A.research, "Look for company references in the library", "own:references"
    ),
    "productivity.plan": capability(
        A.productivity, "Prioritize open tasks by deadline", "own:tasks"
    ),
    "productivity.review": capability(
        A.productivity, "Request review of completed tasks", "approval:propose"
    ),
}


class Step(Input):
    tool: str
    agent: AgentKey
    description: str
    depends_on: list[str] = Field(default_factory=list)
    status: Literal[
        "pending",
        "running",
        "completed",
        "failed",
        "unavailable",
        "skipped",
        "cancelled",
    ] = "pending"
    attempts: int = 0
    result: Result | None = None
    error: str = ""


class Trace(Input):
    steps: list[Step] = Field(default_factory=list)
    answer: str = ""
    warning: str = ""
    blocked: str = ""
    provider: str = "local"
    model: str = ""
    input_tokens: int | None = None
    output_tokens: int | None = None
    estimated_usd: float | None = None
    provider_attempts: int = 0
    use_model: bool = False
    selected: AgentKey | None = None


EVENT = re.compile(
    r"(?:please )?(?:create|prepare|schedule) (?:an? )?([a-z ]{2,60}) event (?:for )?(today|tomorrow) at (1[0-2]|[1-9])(?::([0-5]\d))? ?(am|pm)[.!?]?",
    re.I,
)
REVIEW = re.compile(
    r"(?:please )?(?:review|clear|delete|remove) (?:my |all )?completed tasks[.!?]?",
    re.I,
)
# High-risk language is never translated into a tool call. No external write
# executor is registered, even for prompts that bypass these explanatory rules.
BLOCKED = {
    "approval.decide": r"\b(?:approve|reject|bypass approval|grant access)\b",
    "message.send": r"\b(?:send|forward|reply|post|publish|archive|trash)\b",
    "application.submit": r"\b(?:apply|submit)\b",
    "calendar.change": r"\b(?:schedule|reschedule|cancel|move|book|invite)\b.*\b(?:event|meeting|appointment|calendar|interview)\b|\b(?:update|edit|change|add|create)\b.*\b(?:calendar|meeting|event)\b",
    "repository.write": r"\b(?:push|merge|force-push|commit changes|(?:open|create|close|assign|edit|rerun|change) (?:a |an |the )?(?:pull request|issue|workflow|branch|repository|secret|permissions?))\b",
    "deployment.publish": r"\b(?:deploy|release to production)\b",
    "resource.write": r"\b(?:delete|remove|overwrite|erase|rename|execute|modify|upload|write to|edit file|change file)\b",
}
RULES = {
    A.career: r"\b(?:jobs?|career|roles?|opportunities|resume|résumé|interviews?|applications?|hiring)\b",
    A.gate: r"\b(?:gate|study|revise|revision|mock tests?|syllabus|weakest subjects?|practice questions?|test me|explain this concept|formulas?|previous.year questions?|pyqs?)\b",
    A.rbi: r"\b(?:rbi|grade b|monetary policy|banking|inflation|repo rate|imf|world bank|crr|slr|mpc|gdp|cpi|wpi|sebi|nabard|npci|upi|cbdc|fintech|financial inclusion|union budget|economic survey|finance mcqs?|world economic outlook|digital rupee|bis)\b",
    A.developer: r"\b(?:github|repos?|repositor(?:y|ies)|portfolio|pull requests?|commits?|coding|projects?|workflows?|code review|codex)\b",
    A.email: r"\b(?:e-?mails?|gmail|inbox|mailbox|recruiters?|interview invitations?)\b",
    A.research: r"\b(?:research|references?|library|articles?|papers?|pdfs?|technology|documents?)\b",
    A.productivity: r"\b(?:tasks?|priorit(?:y|ies|ize)|deadlines?|briefing|agenda|calendar|focus|plan my day)\b",
}


def classify(text: str) -> list[AgentKey]:
    agents = [agent for agent, rule in RULES.items() if re.search(rule, text, re.I)]
    if A.rbi in agents:
        if A.developer in agents and not re.search(
            RULES[A.developer], re.sub("repo rate", "", text, flags=re.I), re.I
        ):
            agents.remove(A.developer)
        if A.gate in agents and not re.search(r"\bgate\b", text, re.I):
            agents.remove(A.gate)
    if (
        A.rbi in agents
        and A.research in agents
        and not re.search(r"\band\b", text, re.I)
    ):
        agents.remove(A.research)
    return agents


def plan(
    text: str, selected: AgentKey | None = None, suggested: list[AgentKey] | None = None
) -> Trace:
    trace = Trace(selected=selected)

    def add(tool: str, *deps: str) -> None:
        spec = TOOLS[tool]
        trace.steps.append(
            Step(
                tool=tool,
                agent=spec.agent,
                description=spec.description,
                depends_on=list(deps),
            )
        )

    if REVIEW.fullmatch(text) and selected in (None, A.productivity):
        add("productivity.review")
        return trace
    if (
        selected in (None, A.productivity)
        and (match := EVENT.fullmatch(text))
        and not any(re.search(pattern, match[1], re.I) for pattern in BLOCKED.values())
    ):
        add("productivity.event")
        return trace
    for action, pattern in BLOCKED.items():
        if re.search(pattern, text, re.I | re.S):
            trace.blocked = action
            trace.answer = "This action requires explicit human approval and an authorized executor. No action was taken. Use Approvals for existing task reviews."
            return trace
    agents = [selected] if selected else (classify(text) or suggested or [])
    knowledge = bool(
        re.search(
            r"\b(?:knowledge|uploaded|my notes|my documents|my papers|lecture notes|my pdfs?|(?:in|from) (?:my )?collection)\b",
            text,
            re.I,
        )
    )
    if (
        knowledge
        and selected in (None, A.research, A.career, A.gate, A.rbi, A.developer)
        and A.email not in agents
    ):
        add("research.knowledge")
        agents = [a for a in agents if a in (A.career, A.gate, A.rbi, A.developer)]
    if A.email in agents and (A.email in classify(text) or selected == A.email):
        draft = bool(re.search(r"\b(?:draft|replies|responses)\b", text, re.I))
        add("email.draft" if draft else "email.summary")
        if (
            not draft
            and not selected
            and re.search("interview", text, re.I)
            and re.search("plan|preparation|prepare", text, re.I)
        ):
            add("career.interview", "email.summary")
            add("productivity.calendar", "career.interview")
        elif (
            not draft
            and not selected
            and re.search(r"jobs?|opportunit|recruiter", text, re.I)
        ):
            add("career.mail", "email.summary")
        return trace
    if (
        not knowledge
        and selected in (None, A.productivity)
        and re.search(
            r"\b(?:meetings?|calendar|free slot|availability|appointments?|events?|study slot)\b",
            text,
            re.I,
        )
    ):
        add("productivity.calendar")
        return trace
    for agent in dict.fromkeys(agents):
        if agent == A.career:
            add("career.list")
            add("career.rank", "career.list")
            if re.search("resume|résumé", text, re.I):
                add("career.resume")
            if re.search("interview|mock questions", text, re.I):
                add("career.practice", "career.rank")
            if re.search(r"strategy|application|suitable|shortlist", text, re.I):
                add("research.companies", "career.rank")
                add("career.strategy", "career.rank", "research.companies")
        else:
            add(
                {
                    A.gate: "gate.plan",
                    A.rbi: "rbi.sources",
                    A.research: "research.search",
                    A.email: "email.summary",
                    A.developer: "developer.review",
                    A.productivity: "productivity.plan",
                }[agent]
            )
    if not trace.steps:
        trace.answer = "Which area should I use? Choose an agent or ask about your saved jobs, study plan, projects, references or priorities."
    return trace


def permitted(step: Step, text: str, enabled: set[str]) -> bool:
    spec = TOOLS.get(step.tool)
    return bool(
        spec
        and spec.available
        and spec.agent == step.agent
        and step.agent in enabled
        and (
            spec.permission.startswith("own:")
            or spec.permission == "plan:read"
            or (spec.permission == "approval:propose" and REVIEW.fullmatch(text))
        )
    )
