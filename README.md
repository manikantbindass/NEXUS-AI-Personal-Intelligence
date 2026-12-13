# NEXUS AI — Personal Intelligence System

**Find a passage in your notes and check it against the original page.** NEXUS AI starts with a local Research Library for searchable PDFs. Its longer-term goal is to bring career discovery, exam preparation, developer work, email and planning together under one permission system.

[Quick start](#quick-start) · [How search works](#how-search-works) · [Agent roadmap](#agent-roadmap) · [System design](docs/architecture/system-design.md) · [Security](docs/security/security-model.md)

![The NEXUS AI Research Library with a PDF drop area, keyword search and passages panel](docs/research-library.png)

## What works today

Phase 1 runs on your computer with **no API key, cloud account or database**. Choose one PDF, search for a few words and get up to five excerpts. Each result includes the PDF page number and the terms it matched. The app saves no document library or query history.

For example, open your own policy report and search for `inflation outlook`. Pages with both words in the same passage rank above pages with one. Compare the excerpt with the original PDF before quoting it. If neither word occurs, the app reports no matching passages.

**Scope** · Search uses exact words. Scanned pages need OCR first. Generated answers, semantic retrieval, autonomous routing, external integrations and scheduled reports are future work. Use this version only on a trusted local computer.

## Quick start

Use Python 3.13 and Node.js 24 with npm. If you already have the project, start in the repository root. Otherwise, clone it first.

```sh
git clone https://github.com/manikantbindass/NEXUS-AI-Personal-Intelligence.git
cd NEXUS-AI-Personal-Intelligence
```

If you're previewing Phase 1 before it lands on `main`, run `git switch codex/phase-1-research` after cloning.

**1. Start the API** in a terminal. On Windows PowerShell, run the following.

```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend/requirements-dev.txt
cd backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8015
```

<details>
<summary>macOS or Linux</summary>

```sh
python3.13 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements-dev.txt
cd backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8015
```

</details>

**2. Start the web app** in a second terminal from the repository root.

```sh
cd frontend
npm ci
npm run dev
```

**3. Open [Research Library](http://127.0.0.1:3001)** and choose an unlocked PDF with selectable text. The limits are 5 MiB, 100 pages and one million normalized characters. Enter up to 200 characters of search terms. Use **Remove** to clear the chosen source and results.

Alternatively, run `docker compose up --build` from the repository root with Docker running. Open the same address. Use `docker compose down` to stop the services. Both setups use fixed loopback ports and require no environment file.

## How search works

```mermaid
flowchart LR
    A[Next.js interface] --> B[FastAPI validation]
    B --> C[Coordinator allowlist]
    C --> D[PyMuPDF worker]
    D --> E[Rank passages per page]
    E --> F[Cited excerpts]
```

The browser sends the selected file to the local API for each search. The worker normalizes whitespace, reads overlapping 60-word passages and counts distinct matching terms without regard to case. The best passage on each page competes for five result slots. PDF page numbers start at 1 and can differ from printed page labels.

The match count measures word overlap. It cannot establish whether a passage answers a question or whether a claim is true. See the [search contract and target architecture](docs/architecture/system-design.md).

## Agent roadmap

| Agent | Intended use | Availability |
| --- | --- | --- |
| Research and knowledge | Trace claims to document excerpts and source pages | Local PDF keyword search |
| Career intelligence | Match a resume to sourced entry-level roles and track applications | Planned |
| GATE preparation | Practice official and generated questions separately and revisit mistakes | Planned |
| RBI Grade B | Follow dated publications, indicators and policy changes | Planned |
| Developer intelligence | Review GitHub activity, tests, documentation and portfolio gaps | Planned |
| Email intelligence | Find interview invitations, deadlines and draft replies | Planned |
| Personal productivity | Schedule study around commitments and compare planned and completed hours | Planned |

Only local research is enabled. The target coordinator will check grants and request explicit approval before consequential actions such as sending mail, applying for a job, pushing code or changing calendar events. See the [security model](docs/security/security-model.md) and [implementation roadmap](docs/roadmap/implementation-roadmap.md).

## Local API

| Endpoint | Contract |
| --- | --- |
| [`GET /health`](http://127.0.0.1:8015/health) | Returns `{"status":"ok"}` when the API is listening. |
| `POST /v1/research/search` | Send raw PDF bytes with `Content-Type: application/pdf`. Use percent-encoded UTF-8 values for `X-Filename` and `X-Query`. Returns filename, page count, distinct term count and citations. |
| [`GET /openapi.json`](http://127.0.0.1:8015/openapi.json) | Machine-readable request and response schemas. |

```sh
curl -X POST http://127.0.0.1:8015/v1/research/search -H "Content-Type: application/pdf" -H "X-Filename: notes.pdf" -H "X-Query: inflation%20outlook" --data-binary "@notes.pdf"
```

Use `curl.exe` in Windows PowerShell. Replace `notes.pdf` with your own file. The service rejects oversized uploads (413), invalid media (415) and unreadable documents or invalid queries (422). If both workers are busy (429), retry later. A worker failure (503) or timeout (504) may require a shorter file.

## Verification

Activate the Python environment first. Stop running development servers before browser tests. Each block starts at the repository root.

```sh
cd backend
ruff check .
ruff format --check .
mypy app tests
python -m pytest -q
```

```sh
cd frontend
npm ci
npm run lint
npm run typecheck
npm run build
npx playwright install chromium
npm test
```

Playwright starts both services and tests desktop and phone layouts against a generated PDF. Set `BROWSER_CHANNEL=chrome` to use installed Chrome instead. Set `CAPTURE_README=1` to refresh the screenshot. `NEXT_TELEMETRY_DISABLED=1` disables Next.js telemetry.

## Troubleshooting

- **Search unavailable** — Check [API health](http://127.0.0.1:8015/health). Confirm the web app runs on port 3001 and the API on 8015. Free occupied ports before restarting.
- **No selectable text** — Try selecting words in a PDF reader. Run OCR separately for image-only pages.
- **No matching passages** — Try the document's exact spelling. A singular and its plural are different tokens.

## Contributing

Read [AGENTS.md](AGENTS.md) before editing. Use a feature branch, include tests and documentation, and open a pull request with check results. The next proposed phase is identity, data ownership and approvals. It requires owner approval before implementation.

[MIT license](LICENSE)
