"""Versioned DAG and wall-clock schedules. All operations are allowlisted."""

from datetime import UTC, datetime, timedelta
from typing import Literal, Self
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import Field, model_validator

from app.schemas import Input

EVENTS = (
    "gmail.important",
    "github.issue",
    "github.pull",
    "github.failure",
    "document.uploaded",
    "document.indexed",
    "career.new",
    "approval.requested",
    "workflow.failed",
)
TOOLS = {
    "email.summary": "Important Gmail",
    "productivity.calendar": "Calendar",
    "career.list": "Job opportunities",
    "career.rank": "Resume match",
    "career.discover": "Check configured job boards",
    "career.trends": "Market snapshot",
    "gate.plan": "GATE revision",
    "rbi.sources": "Financial evidence",
    "rbi.study": "Grade B review",
    "research.search": "Saved references",
    "research.knowledge": "Knowledge retrieval",
    "developer.review": "GitHub and portfolio",
    "productivity.plan": "Next priorities",
    "productivity.summary": "Task and study totals",
    "condition": "Has evidence?",
    "approval": "Review checkpoint",
    "task": "Create a local task",
    "archive": "Save report to Knowledge",
    "notify": "In-app update",
}
GATES = {"approval", "task", "archive"}


class Schedule(Input):
    kind: Literal["manual", "daily", "weekly", "monthly", "custom", "event"] = "manual"
    timezone: str = Field(default="Asia/Kolkata", max_length=64)
    times: list[str] = Field(
        default_factory=lambda: ["07:00"], min_length=1, max_length=6
    )
    days: list[int] = Field(default_factory=lambda: [0], max_length=7)
    month_day: int = Field(default=1, ge=1, le=31)
    event: str = ""

    @model_validator(mode="after")
    def check(self) -> Self:
        try:
            ZoneInfo(self.timezone)
        except (ZoneInfoNotFoundError, ValueError):
            raise ValueError("Unknown timezone") from None
        import re

        if any(
            not re.fullmatch(r"(?:[01][0-9]|2[0-3]):[0-5][0-9]", s) for s in self.times
        ) or any(d not in range(7) for d in self.days):
            raise ValueError
        if self.kind in ("weekly", "custom") and not self.days:
            raise ValueError
        if self.kind == "event" and self.event not in EVENTS:
            raise ValueError
        if self.kind != "custom" and len(self.times) != 1:
            raise ValueError
        return self

    def next_after(self, stamp: datetime) -> datetime | None:
        if self.kind in ("manual", "event"):
            return None
        zone = ZoneInfo(self.timezone)
        today = stamp.astimezone(zone).date()
        # A DST gap can also remove the only monthly occurrence.
        for offset in range(128):
            day = today + timedelta(days=offset)
            if self.kind == "monthly" and day.day != self.month_day:
                continue
            if self.kind in ("weekly", "custom") and day.weekday() not in self.days:
                continue
            for t in sorted(set(self.times)):
                wall = datetime.fromisoformat(f"{day}T{t}")
                utc = wall.replace(tzinfo=zone, fold=0).astimezone(UTC)
                if utc > stamp and utc.astimezone(zone).replace(tzinfo=None) == wall:
                    return utc
        raise ValueError("Unreachable schedule")


class Node(Input):
    tool: str
    prompt: str = Field(default="", max_length=450)
    after: list[int] = Field(default_factory=list, max_length=12)
    retries: int = Field(default=1, ge=0, le=3)
    timeout: int = Field(default=15, ge=1, le=60)


class Definition(Input):
    name: str = Field(min_length=1, max_length=90)
    description: str = Field(default="", max_length=300)
    schedule: Schedule = Field(default_factory=Schedule)
    steps: list[Node] = Field(min_length=1, max_length=12)
    parallel: int = Field(default=2, ge=1, le=3)
    alerts: bool = True

    @model_validator(mode="after")
    def validate_graph(self) -> Self:
        if not self.name.strip():
            raise ValueError
        for i, node in enumerate(self.steps):
            if (
                node.tool not in TOOLS
                or any(d < 0 or d >= i for d in node.after)
                or len(set(node.after)) != len(node.after)
            ):
                raise ValueError
            if node.tool == "career.rank" and not any(
                self.steps[d].tool == "career.list" for d in node.after
            ):
                raise ValueError
            if node.tool in ("archive", "condition") and not node.after:
                raise ValueError
            if node.tool == "task" and not 1 <= len(node.prompt.strip()) <= 180:
                raise ValueError
            if node.tool == "research.knowledge" and not node.prompt.strip():
                raise ValueError
            if self.schedule.kind == "event" and node.tool in (
                "career.discover",
                "archive",
            ):
                raise ValueError("Event loops are forbidden")
        if sum(n.tool == "career.discover" for n in self.steps) > 1:
            raise ValueError
        return self


def templates() -> list[Definition]:
    def build(
        name: str, desc: str, at: str, steps: list[str], days: list[int] | None = None
    ) -> Definition:
        nodes = []
        for i, label in enumerate(steps):
            tool, _, query = label.partition("|")
            deps = (
                [i - 1]
                if i and (tool == "career.rank" or steps[i - 1] == "career.discover")
                else []
            )
            nodes.append(
                Node(
                    tool=tool,
                    prompt=query,
                    after=deps,
                    timeout=45 if tool == "career.discover" else 15,
                )
            )
        nodes.append(Node(tool="notify", after=list(range(len(nodes)))))
        return Definition(
            name=name,
            description=desc,
            schedule=Schedule(
                kind="weekly" if days else "daily", days=days or [0], times=[at]
            ),
            steps=nodes,
        )

    return [
        build(
            "Morning intelligence briefing",
            "Important mail, calendar, available financial sources, research and new openings.",
            "07:00",
            [
                "email.summary|important unread",
                "productivity.calendar|today",
                "rbi.sources|latest weekly",
                "research.search|economy banking RBI current affairs",
                "career.list",
            ],
        ),
        build(
            "Career opportunity intelligence",
            "Check configured boards, prioritize fresher roles and compare reviewed skills.",
            "10:30",
            ["career.discover", "career.list", "career.rank"],
        ),
        build(
            "Technical intelligence",
            "Saved engineering news, private references and selected repository issues.",
            "13:00",
            [
                "research.search|AI software frameworks APIs tools open source",
                "research.knowledge|software engineering",
                "developer.review",
            ],
            [0, 1, 2, 3, 4],
        ),
        build(
            "Evening learning review",
            "Recorded study, weak topics and revision suggestions.",
            "19:00",
            ["gate.plan|weak topics", "rbi.study", "productivity.summary|today"],
        ),
        build(
            "Tomorrow planning",
            "Review tasks and commitments before planning tomorrow.",
            "21:00",
            [
                "productivity.summary|today",
                "productivity.calendar|tomorrow",
                "productivity.plan|tomorrow",
            ],
        ),
        build(
            "Monday career report",
            "Market signals from your tracked roles and skill gaps.",
            "10:30",
            ["career.list|weekly", "career.rank", "career.trends"],
            [0],
        ),
        build(
            "Wednesday exam review",
            "GATE and Grade B activity and revision priorities.",
            "19:00",
            ["gate.plan|weak topics", "rbi.study", "productivity.summary|week"],
            [2],
        ),
        build(
            "Friday project review",
            "Repository activity, contribution opportunities and portfolio recommendations.",
            "13:00",
            ["developer.review"],
            [4],
        ),
        build(
            "Sunday weekly review",
            "Completed work, learning consistency and next week's plan.",
            "19:00",
            [
                "productivity.summary|week",
                "developer.review",
                "productivity.plan|next week",
            ],
            [6],
        ),
    ]
