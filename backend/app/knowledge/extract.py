"""Bounded, offline extraction. Run in a disposable AnyIO process."""

import csv
import io
import posixpath
import re
import zipfile
from html.parser import HTMLParser
from typing import NamedTuple
from xml.etree import ElementTree as ET

from app.agents.research import MAX_CHARS, MAX_PAGES, DocumentError

OFFICE = {
    "docx": "wordprocessingml.document",
    "xlsx": "spreadsheetml.sheet",
    "pptx": "presentationml.presentation",
}
KINDS = (*OFFICE, "pdf", "csv", "txt", "md", "html", "png", "jpg", "jpeg")
MAX_BYTES = 5 * 1024 * 1024


class Block(NamedTuple):
    page: int | None
    section: str
    text: str


class Parsed(NamedTuple):
    pages: int
    blocks: list[Block]
    ocr: int


def signature(kind: str, raw: bytes) -> None:
    prefix = {
        "pdf": b"%PDF-",
        "png": b"\x89PNG\r\n\x1a\n",
        "jpg": b"\xff\xd8\xff",
        "jpeg": b"\xff\xd8\xff",
        **dict.fromkeys(OFFICE, b"PK\x03\x04"),
    }
    if (
        kind not in KINDS
        or not raw
        or (kind in prefix and not raw.startswith(prefix[kind]))
    ):
        raise DocumentError("File extension and contents do not match.")
    if kind not in prefix and (
        b"\0" in raw
        or raw.startswith(tuple(prefix.values()))
        or raw.startswith(b"MZ\x90")
    ):
        raise DocumentError("Choose UTF-8 text or the correct binary file type.")


class Reader(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.out = io.StringIO()
        self.hidden = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag in ("script", "style", "template", "noscript", "iframe", "svg"):
            self.hidden += 1
        if not self.hidden:
            if re.fullmatch("h[1-6]", tag):
                self.out.write("\n" + "#" * int(tag[-1]) + " ")
            elif tag in ("p", "div", "li", "br", "tr", "article", "section", "title"):
                self.out.write("\n")
            elif tag in ("td", "th"):
                self.out.write(" | ")

    def handle_endtag(self, tag: str) -> None:
        if tag in ("script", "style", "template", "noscript", "iframe", "svg"):
            self.hidden = max(0, self.hidden - 1)
        if not self.hidden and tag.startswith("h"):
            self.out.write("\n")

    def handle_data(self, data: str) -> None:
        if not self.hidden:
            self.out.write(data)


def sections(text: str, page: int | None = None, heading: str = "") -> list[Block]:
    blocks = []
    lines: list[str] = []

    def flush() -> None:
        if lines:
            blocks.append(Block(page, heading, "\n".join(lines)))
        lines.clear()

    stack: list[str] = []
    for raw in text.splitlines():
        line = " ".join(raw.split())
        if not line:
            continue
        match = re.match(r"^(#{1,6})\s+(.+)", line)
        if match or (
            len(line) < 70
            and (line.endswith(":") or (line.isupper() and len(line.split()) < 8))
        ):
            flush()
            depth = len(match[1]) if match else 1
            stack = stack[: depth - 1] + [(match[2] if match else line)[:120]]
            heading = " / ".join(stack)[-240:]
        lines.append(line)
    flush()
    return blocks


def office(raw: bytes, kind: str) -> list[Block]:
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        files = z.infolist()
        if (
            len(files) > 500
            or len(set(z.namelist())) != len(files)
            or sum(x.file_size for x in files) > 20_000_000
            or any(
                x.flag_bits & 1
                or re.search(
                    r"vbaProject|embeddings/|activeX|\.exe$|\.\./|\\", x.filename, re.I
                )
                for x in files
            )
        ):
            raise DocumentError("Unsafe or oversized Office archive.")

        def xml(path: str) -> ET.Element:
            data = z.read(path)
            if (
                len(data) > 5_000_000
                or b"\0" in data
                or re.search(rb"<!\s*(DOCTYPE|ENTITY)", data, re.I)
            ):
                raise DocumentError("Unsupported Office XML.")
            return ET.fromstring(data.decode("utf-8-sig"))

        types = xml("[Content_Types].xml")
        formats = " ".join(x.get("ContentType", "") for x in types)
        if (
            OFFICE[kind] + ".main+xml" not in formats
            or "macroenabled" in formats.lower()
        ):
            raise DocumentError("Office type mismatch or macro-enabled file.")

        def runs(node: ET.Element) -> str:
            return "".join(t.text or "" for t in node.findall(".//{*}t"))

        if kind == "docx":
            root = xml("word/document.xml")
            lines = []
            for para in root.findall(".//{*}p"):
                style = para.find(".//{*}pStyle")
                level = (
                    re.search(
                        r"heading\s*([1-6])", " ".join(style.attrib.values()), re.I
                    )
                    if style is not None
                    else None
                )
                lines.append(("#" * int(level[1]) + " " if level else "") + runs(para))
            return sections("\n".join(lines))
        base, filename = (
            ("ppt", "presentation") if kind == "pptx" else ("xl", "workbook")
        )
        manifest = xml(f"{base}/{filename}.xml")
        links = {
            r.attrib["Id"]: posixpath.normpath(
                posixpath.join(base, r.attrib["Target"])
            ).lstrip("/")
            for r in xml(f"{base}/_rels/{filename}.xml.rels")
            if r.get("TargetMode") != "External"
        }
        shared = (
            [runs(si) for si in xml("xl/sharedStrings.xml")]
            if "xl/sharedStrings.xml" in z.namelist()
            else []
        )
        output = []
        total = 0
        nodes = manifest.findall(".//{*}sldId" if kind == "pptx" else ".//{*}sheet")
        if len(nodes) > 100:
            raise DocumentError("Choose up to 100 slides or sheets.")
        for i, node in enumerate(nodes, 1):
            path = links[next(v for k, v in node.attrib.items() if k.endswith("}id"))]
            if not path.startswith(base + "/"):
                raise DocumentError("Invalid internal reference.")
            root = xml(path)
            if kind == "pptx":
                paras = [runs(p) for p in root.findall(".//{*}p")]
                text = "\n".join(paras).strip()
                if text:
                    output.append(
                        Block(None, f"Slide {i} · " + text.splitlines()[0][:110], text)
                    )
                total += len(text)
            else:
                rows = []
                for row in root.findall(".//{*}row"):
                    cells = []
                    for c in row.findall("{*}c"):
                        val = c.findtext("{*}v") or runs(c)
                        if c.get("t") == "s":
                            if not val.isdecimal():
                                raise ValueError
                            val = shared[int(val)]
                        total += len(val) + 3
                        if total > MAX_CHARS:
                            raise DocumentError("Worksheet text exceeds limit.")
                        cells.append(c.get("r", "") + " " + val)
                    rows.append(" | ".join(cells))
                output.append(
                    Block(None, "Sheet · " + node.attrib["name"], "\n".join(rows))
                )
        return output


def extract(raw: bytes, kind: str) -> Parsed:
    signature(kind, raw)
    pages = ocr = 0
    blocks: list[Block] = []
    if kind in ("pdf", "png", "jpg", "jpeg"):
        import pymupdf

        with pymupdf.open(stream=raw, filetype=kind) as doc:  # type: ignore[no-untyped-call]
            if (
                doc.needs_pass
                or doc.page_count > MAX_PAGES
                or (kind == "pdf" and not doc.is_pdf)
            ):
                raise DocumentError("Use an unlocked file of up to 100 pages.")
            pages = doc.page_count
            size = 0
            for page in doc:
                if page.rect.get_area() > 2_000_000:
                    raise DocumentError("Page dimensions exceed the rendering limit.")
                text = page.get_text("text", sort=True)
                if not text.strip() and (
                    page.get_images() or kind != "pdf" or page.get_drawings()
                ):
                    try:
                        tp = page.get_textpage_ocr(full=True, dpi=170, language="eng")
                        text = page.get_text("text", textpage=tp, sort=True)
                    except Exception as exc:
                        raise DocumentError(
                            "OCR unavailable. Install English Tesseract data and retry."
                        ) from exc
                    if not text.strip():
                        raise DocumentError(
                            "OCR found no readable text. Try a clearer scan."
                        )
                    ocr += 1
                size += len(text)
                if size > MAX_CHARS:
                    raise DocumentError("Too much extracted text.")
                blocks.extend(
                    sections(text, page.number + 1 if kind == "pdf" else None)
                )
    elif kind in OFFICE:
        blocks = office(raw, kind)
    else:
        text = raw.decode("utf-8-sig")
        if len(text) > MAX_CHARS or re.search(r"[\x00-\x08\x0b\x0e-\x1f]", text):
            raise DocumentError("Invalid or oversized text.")
        if kind == "html":
            if not re.search(r"<[a-zA-Z][^>]*>", text):
                raise DocumentError("Expected HTML markup.")
            parser = Reader()
            parser.feed(text)
            parser.close()
            text = parser.out.getvalue()
        if kind == "csv":
            rows = csv.reader(io.StringIO(text), strict=True)
            blocks = [Block(None, "CSV table", "\n".join(" | ".join(r) for r in rows))]
        else:
            blocks = sections(text)
    blocks = [b for b in blocks if b.text.strip()]
    if not blocks or sum(len(b.text) for b in blocks) > MAX_CHARS:
        raise DocumentError(
            "No usable text or document exceeds one million characters."
        )
    return Parsed(pages, blocks, ocr)


def split(blocks: list[Block], size: int, overlap: int) -> list[Block]:
    if not 250 <= size <= 4000 or not 0 <= overlap < size // 2:
        raise DocumentError("Check chunk size and overlap.")
    result = []
    for page, heading, text in blocks:
        start = 0
        while start < len(text):
            end = min(len(text), start + size)
            if end < len(text):
                for marker in ("\n", ". ", "? ", "! ", " "):
                    pos = text.rfind(marker, start + size // 2, end)
                    if pos >= 0:
                        end = pos + len(marker)
                        break
            part = text[start:end].strip()
            if part:
                result.append(Block(page, heading, part))
            if len(result) > 1500:
                raise DocumentError("Too many sections. Split the document and retry.")
            if end == len(text):
                break
            start = end - overlap
            if overlap:
                boundary = text.find("\n" if " | " in part else " ", start, end)
                if boundary >= 0:
                    start = boundary + 1
    return result
