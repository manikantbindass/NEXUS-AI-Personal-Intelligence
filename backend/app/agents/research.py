"""Return only text that can be traced to the supplied PDF."""

import re

from pydantic import BaseModel, ConfigDict, Field

MAX_PAGES = 100
MAX_CHARS = 1_000_000
WORD = re.compile(r"\w+")
CHUNK_WORDS = 60


class SearchRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    filename: str = Field(min_length=1, max_length=255)
    query: str = Field(min_length=1, max_length=200)


class Citation(BaseModel):
    page: int = Field(ge=1)
    excerpt: str = Field(min_length=1)
    matched_terms: list[str] = Field(min_length=1)


class SearchResult(BaseModel):
    filename: str
    pages: int
    term_count: int
    citations: list[Citation] = Field(max_length=5)


class DocumentError(ValueError):
    """A safe message that can be shown to the reader."""


def words(text: str) -> set[str]:
    return set(WORD.findall(text.casefold()))


def extract(pdf: bytes) -> list[str]:
    # Load the native parser only in the worker process.
    import pymupdf

    try:
        with pymupdf.open(stream=pdf, filetype="pdf") as doc:  # type: ignore[no-untyped-call]
            if not doc.is_pdf or doc.needs_pass:
                raise DocumentError("Choose an unlocked PDF.")
            if doc.page_count > MAX_PAGES:
                raise DocumentError(f"Choose a PDF with at most {MAX_PAGES} pages.")
            pages: list[str] = []
            size = 0
            for page in doc:
                text = " ".join(page.get_text("text", sort=True).split())
                size += len(text)
                if size > MAX_CHARS:
                    raise DocumentError("Too much text. Try a shorter PDF.")
                pages.append(text)
            if not any(pages):
                raise DocumentError("No selectable text found. Try a text-based PDF.")
            return pages
    except DocumentError:
        raise
    except Exception as exc:
        raise DocumentError(
            "Unable to read this PDF. Check the file and retry."
        ) from exc


def search(request: SearchRequest, pdf: bytes) -> SearchResult:
    terms = words(request.query)
    if not terms:
        raise DocumentError("Enter at least one search term.")
    pages = extract(pdf)
    hits: list[Citation] = []
    for number, text in enumerate(pages, start=1):
        tokens = text.split()
        best: Citation | None = None
        for offset in range(0, len(tokens), CHUNK_WORDS - 15):
            excerpt = " ".join(tokens[offset : offset + CHUNK_WORDS])
            matches = terms & words(excerpt)
            if matches and (not best or len(matches) > len(best.matched_terms)):
                best = Citation(
                    page=number, excerpt=excerpt, matched_terms=sorted(matches)
                )
        if best:
            hits.append(best)
    hits.sort(key=lambda hit: len(hit.matched_terms), reverse=True)
    return SearchResult(
        filename=request.filename,
        pages=len(pages),
        term_count=len(terms),
        citations=hits[:5],
    )
