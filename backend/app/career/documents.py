"""Bounded extraction in the existing cancellable process-worker architecture."""

import io
import re
import zipfile
from xml.etree import ElementTree

from .contracts import TECH, Candidate, Json

MAX_BYTES = 3 * 1024 * 1024
SKILLS = (
    TECH
    + ", SQL, PostgreSQL, MongoDB, Redis, Docker, Spring Boot, FastAPI, Kubernetes, AWS, Azure, GCP, Git, GraphQL, C++, C#, Go, Rust, Solidity, HTML, CSS, Linux, Angular, Vue, Django, Kafka, MySQL, Terraform, Pandas, PyTorch, OAuth, SAML, SIEM, DSA, Express, Machine Learning, CI/CD, Microservices"
)
ALIASES = {
    "Go": r"(?-i:Go|GO)|golang",
    "React": r"react(?:\.js|js)?",
    "JavaScript": r"java\s?script|\bjs",
    "Next.js": r"next\.?js",
    "Node.js": r"node\.?js",
    "REST APIs": r"restful(?: apis?)?|rest apis?|(?-i:REST)",
    "LLM": r"llms?|large language models?",
    "RAG": r"rag|retrieval.augmented generation",
    "Vector databases": r"vector (?:databases?|dbs?)",
    "SOC 2": r"soc ?2",
    "PostgreSQL": r"postgres(?:ql)?",
}
PATTERNS = {
    name: re.compile(
        r"(?<![\w])(?:" + ALIASES.get(name, re.escape(name)) + r")(?![\w])", re.I
    )
    for name in SKILLS.split(", ")
}
SECTIONS = {
    "summary": "professional summary|summary|objective|about me|profile",
    "skills": "technical skills|skills|technologies|tech stack|core competencies",
    "education": "education|academic qualifications|academics",
    "experience": "(?:professional |work |relevant )?experience|employment history",
    "internships": "internships?|internship experience",
    "projects": "(?:personal |selected |academic )?projects?",
    "certifications": "certifications?|certificates|licenses",
    "achievements": "achievements?|awards(?: and honors)?|accomplishments",
}


def detect(text: str) -> list[str]:
    return [k for k, v in PATTERNS.items() if v.search(text)]


def docx(raw: bytes) -> str:
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        entries = z.infolist()
        if (
            len(entries) > 400
            or sum(e.file_size for e in entries) > 12000000
            or len(set(z.namelist())) != len(entries)
        ):
            raise ValueError
        for e in entries:
            if e.flag_bits & 1 or re.search(
                r"vbaProject|embeddings/|activeX|\.exe$|\.\./", e.filename, re.I
            ):
                raise ValueError
        content = z.read("[Content_Types].xml")
        if (
            b"wordprocessingml.document.main+xml" not in content
            or b"macroEnabled" in content
        ):
            raise ValueError
        xml = z.read("word/document.xml")
        if (
            len(xml) > 2000000
            or b"\x00" in xml
            or re.search(rb"<!\s*(DOCTYPE|ENTITY)", xml, re.I)
        ):
            raise ValueError
        root = ElementTree.fromstring(xml.decode("utf-8-sig"))
        ns = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
        return "\n".join(
            "".join(t.text or "" for t in p.iter(ns + "t")) for p in root.iter(ns + "p")
        )


def read(raw: bytes, kind: str) -> str:
    if kind == "pdf" and raw.startswith(b"%PDF-"):
        import pymupdf

        with pymupdf.open(stream=raw, filetype="pdf") as pdf:  # type: ignore[no-untyped-call]
            if (
                pdf.needs_pass
                or not pdf.is_pdf
                or pdf.page_count > 25
                or pdf.embfile_count()
            ):
                raise ValueError
            pages = []
            for page in pdf:
                pages.append(page.get_text("text", sort=True))
                if sum(map(len, pages)) > 100000:
                    raise ValueError
            return "\n".join(pages)
    if kind == "docx" and raw.startswith(b"PK\x03\x04"):
        return docx(raw)
    if kind == "txt" and not raw.startswith((b"PK\x03\x04", b"%PDF-")):
        return raw.decode("utf-8-sig")
    raise ValueError


def extract_text(raw: bytes, kind: str) -> Json:
    text = read(raw, kind).strip()
    if not text or len(text) > 100000 or re.search(r"[\x00-\x08\x0e-\x1f]", text):
        raise ValueError
    return {"text": text}


def parse(raw: bytes, kind: str) -> Json:
    text = str(extract_text(raw, kind)["text"])
    sections: dict[str, list[str]] = {k: [] for k in SECTIONS}
    references: dict[str, int] = {}
    current = ""
    for n, line in enumerate(text.splitlines(), 1):
        line = line.strip()
        for key, pattern in SECTIONS.items():
            m = re.fullmatch(r"(?:" + pattern + r")\s*(?::\s*(.*))?", line, re.I)
            if m:
                current = key
                references.setdefault(key, n)
                line = m[1] or ""
                break
        if current and line:
            sections[current].append(line)
    data = {
        k: "\n".join(lines)[: int(Candidate.model_fields[k].metadata[0].max_length)]
        for k, lines in sections.items()
    }
    data["skills"] = ", ".join(detect(data["skills"]))
    return {
        "text": text,
        "lines": references,
        "profile": Candidate.model_validate(data).model_dump(),
        "mentions": detect(text),
    }


def gaps(candidate: Candidate) -> list[str]:
    return [
        k + " · " + ("missing" if not v else "brief, add evidence")
        for k, v in candidate.model_dump().items()
        if k != "years" and (not v or (k != "skills" and len(v) < 35))
    ]
