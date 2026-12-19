"""Reduce optional GitHub diagnostics to a fixed vocabulary at the transport boundary."""

import http.client
import os
import re
from urllib.parse import urlsplit

import httpx
from fastapi import HTTPException

SIGNALS = (
    (
        r"assertionerror|expected [^\n]{0,180}received",
        "An assertion differed from its expected value.",
    ),
    (r"modulenotfound|cannot find module", "A module could not be resolved."),
    (r"timed out|timeouterror", "A timeout was reported."),
    (r"typeerror|type [^\n]{0,180}assignable", "A type error was reported."),
    (r"no space left on device", "The runner reported insufficient disk space."),
    (r"failed to compile|compilation failed", "Compilation failed."),
)


def classify(message: str) -> str:
    return next(
        (label for pattern, label in SIGNALS if re.search(pattern, message, re.I)), ""
    )


def read_redirect(location: str) -> str:
    # No cookies, Authorization header, URL logging or onward redirects.
    uri = urlsplit(location)
    if uri.scheme != "https" or not re.fullmatch(
        r"[a-z0-9]+\.blob\.core\.windows\.net", uri.netloc
    ):
        return ""
    conn = http.client.HTTPSConnection(uri.netloc, timeout=5)
    try:
        conn.request(
            "GET", uri.path + "?" + uri.query, headers={"Range": "bytes=0-262143"}
        )
        with conn.getresponse() as r:
            if r.status not in (200, 206):
                return ""
            return classify(r.read(262144).decode("utf8", "replace"))
    finally:
        conn.close()


def job_signal(client: httpx.Client, token: str, endpoint: str) -> str:
    if os.getenv("GITHUB_READ_JOB_LOGS") != "1":
        return ""
    try:
        with client.stream(
            "GET",
            endpoint,
            headers={"Authorization": "Bearer " + token},
            follow_redirects=False,
        ) as r:
            if r.status_code == 429 or (
                r.status_code == 403 and r.headers.get("x-ratelimit-remaining") == "0"
            ):
                raise HTTPException(429, "GitHub rate limit reached. Retry later.")
            if r.status_code == 302:
                return read_redirect(r.headers.get("location", ""))
    except (OSError, ValueError, httpx.HTTPError, http.client.HTTPException):
        pass
    return ""
