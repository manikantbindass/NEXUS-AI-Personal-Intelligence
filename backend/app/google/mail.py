"""Parse untrusted MIME as inert text. Never follow a URL or fetch an attachment."""

import base64
import re
from datetime import UTC, datetime
from email.header import decode_header, make_header
from email.message import Message
from email.utils import parseaddr
from html.parser import HTMLParser

from fastapi import HTTPException

from .client import GMAIL, Json, request

RULES = {
    "Suspicious": r"verify your password|send (?:your )?(?:otp|password)|gift cards?|claim your prize|seed phrase",
    "GATE": r"\bgate\b.{0,45}(?:exam|20\d\d|admit|prep|score|syllabus|registration|schedule|notification|resource|answer key|course)|graduate aptitude|(?:registration|admit card|schedule|exam).{0,40}\bgate\b",
    "RBI & banking": r"\brbi\b|reserve bank|grade b|monetary policy|banking",
    "Assessments": r"coding (?:test|challenge)|online assessment|assessment invitation",
    "Offers": r"offer letter|pleased to offer|job offer",
    "Rejections": r"not moving forward|not (?:been )?selected|application (?:was )?rejected|regret to inform",
    "Confirmations": r"application received|received your application|thank you for applying",
    "Follow-ups": r"follow.up.{0,40}(?:application|interview)|application reminder",
    "Interviews": r"interview|technical round|phone screen",
    "Recruiters": r"recruiter|talent acquisition|headhunter",
    "Jobs": r"\bjob\b|job offer|hiring|vacancy|application (?:for|status)|internship|career opportunity",
    "Academic": r"university|college|academic|semester|campus|\.edu\b",
    "Finance": r"credited|debited|payment|invoice|transaction|account statement",
    "Deadlines": r"deadline|due (?:by|date)|last date",
    "Promotions": r"unsubscribe|newsletter|sale|discount|promotion",
}
REPLIES = {
    "Interviews": "Thank you for the interview invitation. Could you confirm the time zone, format and any materials I should prepare?",
    "Jobs": "Thank you for the opportunity. Could you share the next steps and the application timeline?",
    "Recruiters": "Thank you for reaching out. I would like to learn more about the role, team and selection process.",
    "Academic": "Thank you for the update. Could you confirm any required documents and the submission process?",
    "General": "Thank you for getting in touch. I appreciate the connection and would be glad to discuss next steps.",
}
REPLIES.update(
    {
        "Assessments": "Thank you. Could you confirm the assessment window and format?",
        "Offers": "Thank you for sharing the offer. I will review the terms and follow up.",
        "Rejections": "Thank you for the update. I would appreciate any feedback you can share.",
        "Confirmations": "Thank you for confirming receipt of my application.",
        "Follow-ups": "Thank you for following up. Could you confirm the next steps?",
    }
)
CAREER = {
    "Jobs",
    "Recruiters",
    "Interviews",
    "Assessments",
    "Offers",
    "Rejections",
    "Confirmations",
    "Follow-ups",
}


class Plain(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.hidden = 0
        self.chunks: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag in ("style", "script", "head", "template", "svg"):
            self.hidden += 1

    def handle_endtag(self, tag: str) -> None:
        if tag in ("style", "script", "head", "template", "svg"):
            self.hidden = max(0, self.hidden - 1)

    def handle_data(self, data: str) -> None:
        if not self.hidden:
            self.chunks.append(data)


def clean(value: str) -> str:
    return re.sub(r"[\x00-\x08\x0b-\x1f\u202a-\u202e\u2066-\u2069]", "", value).strip()


def headers(part: Json) -> dict[str, str]:
    results = {}
    for h in part.get("headers", []):
        try:
            results[h["name"].lower()] = clean(
                str(make_header(decode_header(h["value"])))
            )[:512]
        except (ValueError, LookupError):
            continue
    return results


def content(part: Json, depth: int = 0) -> str:
    mime = part.get("mimeType", "")
    head = headers(part)
    if (
        depth > 10
        or part.get("filename")
        or "attachment" in head.get("content-disposition", "").lower()
    ):
        return ""
    if mime.startswith("multipart/"):
        parts = part.get("parts", [])[:50]
        if mime == "multipart/alternative":
            parts = sorted(parts, key=lambda p: p.get("mimeType") != "text/plain")
            return next((out for p in parts if (out := content(p, depth + 1))), "")
        return "\n".join(content(p, depth + 1) for p in parts)[:32000]
    raw = part.get("body", {}).get("data", "")
    if mime not in ("text/plain", "text/html") or not raw or len(raw) > 500000:
        return ""
    message = Message()
    message["Content-Type"] = head.get("content-type") or str(mime)
    try:
        text = base64.urlsafe_b64decode(raw + "===").decode(
            message.get_content_charset() or "utf-8", "replace"
        )[:32000]
        if mime == "text/html":
            parser = Plain()
            parser.feed(text)
            text = " ".join(parser.chunks)
        return clean(text)
    except (AssertionError, ValueError, LookupError):
        return ""


def analyze(item: Json) -> Json:
    part = item["payload"]
    head = headers(part)
    sender = head.get("from", "")
    subject = head.get("subject", "(no subject)")
    body = content(part) or clean(item.get("snippet", ""))
    source = "\n".join((subject, body[:6000], sender))
    labels = item.get("labelIds", [])
    category = next(
        (name for name, pattern in RULES.items() if re.search(pattern, source, re.I)),
        "General",
    )

    def extract(pattern: str) -> str:
        match = re.search(pattern, source, re.I)
        return match[1].strip()[:140] if match else ""

    deadline = extract(
        r"(?:deadline|apply by|due by|last date|due date)\s*[:\-]?\s*([^\n;]+)"
    )
    role = extract(r"(?:job title|role|position)\s*[:\-]\s*([^\n;]+)")
    contact = parseaddr(sender)[1]
    fields = {"deadline": deadline}
    if category == "GATE":
        fields["mentioned_dates"] = ", ".join(
            dict.fromkeys(
                re.findall(
                    r"\b(?:20\d\d-\d\d-\d\d|\d{1,2}[/.-]\d{1,2}[/.-]20\d\d|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+20\d{2})\b",
                    subject + "\n" + body[:6000],
                    re.I,
                )
            )
        )[:140]
    if category in CAREER:
        fields.update(
            company=extract(r"(?:company|employer)\s*[:\-]\s*([^\n;]+)"),
            role=role,
            experience=extract(
                r"(\d+(?:[-–]\d+)?\+?\s*(?:years?|yrs?)(?: of experience)?)"
            ),
            skills=extract(r"(?:skills|requirements|tech stack)\s*[:\-]\s*([^\n;]+)"),
            interview=extract(
                r"(?:interview (?:date|on|scheduled for)|date)\s*[:\-]?\s*([^\n;]+)"
            ),
            status=extract(
                r"\b(shortlisted|selected|rejected|invited|scheduled|application received|not selected)\b"
            ),
            recruiter=extract(r"(?:contact|recruiter)\s*:\s*([^\n;]+)") or contact,
        )
    important = bool(
        deadline
        or category in CAREER | {"Deadlines", "Suspicious"}
        or "IMPORTANT" in labels
    )
    action = (
        "Verify sender independently"
        if category == "Suspicious"
        else "Check deadline"
        if deadline
        else "Review and consider replying"
        if category in CAREER
        else "Review message"
    )
    return dict(
        sender=sender,
        recipient=head.get("to", ""),
        subject=subject,
        address=contact,
        thread=item.get("threadId", ""),
        summary=" ".join(body.split())[:240],
        fields={k: v for k, v in fields.items() if v},
        category=category,
        important=important,
        unread="UNREAD" in labels,
        action=action,
        agent="Career"
        if category in CAREER
        else "Productivity"
        if deadline
        else category
        if category in ("GATE", "RBI & banking")
        else "Email",
        suggestion=REPLIES.get(
            category,
            ""
            if category in ("Suspicious", "Promotions", "Finance")
            else REPLIES["General"],
        ),
        answered=False,
    )


def leads(items: list[Json]) -> list[Json]:
    """Project the newest career record per role without copying private data into saved jobs."""
    unique: dict[tuple[str, str], Json] = {}
    for item in items:
        if item["category"] not in CAREER:
            continue
        fields = item["fields"]
        key = (
            fields.get("company") or item["sender"],
            fields.get("role") or item["subject"],
        )
        unique.setdefault((key[0].casefold(), key[1].casefold()), item)
    return list(unique.values())


def fetch(token: str, key: str, *, check_inbox: bool = False) -> Json:
    if not re.fullmatch(r"[\w-]{1,128}", key):
        raise HTTPException(502, "Invalid Google message identifier.")
    if check_inbox:
        meta = request(
            f"{GMAIL}/messages/{key}",
            token=token,
            params={"format": "metadata", "fields": "labelIds,threadId,internalDate"},
        )
        if "INBOX" not in meta.get("labelIds", []):
            return meta
    try:
        return request(
            f"{GMAIL}/messages/{key}", token=token, params={"format": "full"}
        )
    except HTTPException as exc:
        if exc.status_code != 413:
            raise
        return request(
            f"{GMAIL}/messages/{key}", token=token, params={"format": "metadata"}
        )


def parse(item: Json, token: str) -> tuple[datetime, Json]:
    received = datetime.fromtimestamp(int(item["internalDate"]) / 1000, UTC)
    facts = analyze(item)
    thread = facts["thread"]
    if facts["category"] in CAREER and re.fullmatch(r"[\w-]{1,128}", thread):
        history = request(
            f"{GMAIL}/threads/{thread}",
            token=token,
            params={"format": "metadata", "fields": "messages(internalDate,labelIds)"},
        )
        facts["answered"] = any(
            "SENT" in m.get("labelIds", [])
            and int(m["internalDate"]) > int(item["internalDate"])
            for m in history.get("messages", [])
        )
    return received, facts
