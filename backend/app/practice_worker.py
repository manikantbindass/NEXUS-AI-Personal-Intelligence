"""Single-use child for Exam Hub. Never import or replay the hosting entry point."""

import json
import os
import subprocess
import sys
from pathlib import Path

EXPORT = "render-paper"


async def run(operation: str, data: bytes) -> bytes:
    import anyio

    # Vercel installs dependencies on the parent's import path. The generic pool
    # also imports the parent's __main__, which can bootstrap the host again.
    # Start only this file and pass the trusted interpreter paths separately.
    paths = [os.path.abspath(p) for p in sys.path]
    env = {
        k: os.environ[k]
        for k in ("SYSTEMROOT", "TEMP", "TMP", "TMPDIR", "LD_LIBRARY_PATH")
        if k in os.environ
    }
    result = await anyio.run_process(
        [
            sys.executable,
            "-I",
            "-B",
            str(Path(__file__).resolve()),
            operation,
            json.dumps(paths),
        ],
        input=data,
        env=env,
        stderr=subprocess.DEVNULL,
        check=False,
    )
    if result.returncode or not result.stdout:
        raise ValueError("Document processing failed.")
    return result.stdout


def main() -> None:
    sys.path[:] = json.loads(sys.argv[2])
    operation = sys.argv[1]
    # Keep any library diagnostics out of the response pipe.
    with os.fdopen(os.dup(sys.stdout.fileno()), "wb") as output:
        os.dup2(sys.stderr.fileno(), sys.stdout.fileno())
        raw = sys.stdin.buffer.read()
        if operation == EXPORT:
            from app.practice_pdf import render

            output.write(render(raw.decode("utf-8")))
        elif operation in ("pdf", "docx", "txt"):
            from app.career.documents import extract_text

            output.write(str(extract_text(raw, operation)["text"]).encode("utf-8"))
        else:
            raise ValueError("Unsupported document operation.")


if __name__ == "__main__":
    main()
