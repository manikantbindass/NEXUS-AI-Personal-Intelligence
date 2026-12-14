<a name="nexus-ai"></a>
<h1 align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/nexus-header-still.png">
    <img src="docs/nexus-header.svg" width="100%" alt="NEXUS AI — Personal Intelligence System. Find the page. Plan the day.">
  </picture>
</h1>

<p align="center">
  <strong>Phase 2 · Private workspaces</strong> &nbsp; / &nbsp; Next.js + FastAPI + PostgreSQL &nbsp; / &nbsp; No model key required
</p>
<p align="center">
  <a href="#quick-start">Quick start</a> &nbsp; · &nbsp;
  <a href="#a-morning-with-nexus-intelligence">Daily briefing</a> &nbsp; · &nbsp;
  <a href="#agent-roadmap">Seven agents</a> &nbsp; · &nbsp;
  <a href="#deployment-checklist">Setup checklist</a> &nbsp; · &nbsp;
  <a href="#student-budget">Budget</a> &nbsp; · &nbsp;
  <a href="docs/architecture/system-design.md">Architecture</a> &nbsp; · &nbsp;
  <a href="docs/security/security-model.md">Security</a>
</p>

## What is NEXUS AI?

NEXUS AI is a personal workspace for students and early-career developers balancing exam preparation, job applications and software projects. The first tool, **Research Library**, helps you find the exact page behind a fact in your notes, a technical manual or an RBI report.

**Today you can sign in, search a local PDF and manage your own tasks.** Review completed tasks before clearing them, change your display name or time zone, and manage your password and session. The [roadmap](docs/roadmap/implementation-roadmap.md) describes seven planned specialists. No external account or model provider is connected.

![The NEXUS AI Research Library with a PDF drop area, keyword search and passages panel](docs/research-library.png)

<details>
<summary>Preview the Phase 2 sign-in screen</summary>

![Sign-in form for the private workspace](docs/sign-in.png)

</details>

## A morning with NEXUS Intelligence

*Illustrative conversation for a future release. Phase 2 does not generate briefings or submit applications.*

> **You**
>
> Good morning. What should I focus on today?

**NEXUS**

Good morning! I'd start with **DBMS revision**, then review the **two strongest job matches**.

| Area | Morning briefing |
| --- | --- |
| **Career** | Three new roles match your technical profile. Two are open to freshers. |
| **RBI Grade B** | I've added two financial developments to your current affairs library. |
| **GATE** | Today's topic is database management systems (DBMS). Five practice questions are ready. |
| **Development** | Codex finished running the backend test suite. The results are ready for your review. |

> **You**
>
> Prepare the application for the second job and create an interview preparation kit.

**NEXUS**

I compared your resume with the second role's requirements and drafted the application. Your interview kit includes practice questions and prompts for explaining how your projects demonstrate the skills the role calls for.

**Awaiting your review.** Nothing has been submitted. I'll need your explicit approval before sending the application.

## Try a search

After [starting the app](#quick-start), choose a PDF with selectable text. Try a few words you expect to see together.

| Your document | Try searching for | What to check on the source page |
| --- | --- | --- |
| RBI monetary policy report | `inflation outlook` | Which period does the forecast cover? |
| GATE operating systems notes | `deadlock prevention` | Which conditions does the example rule out? |
| A role description saved as a PDF | `Python PostgreSQL` | Are both skills required or is one preferred? |

NEXUS returns up to five excerpts with matched terms and PDF page numbers. A passage containing both words ranks above one containing just one. If neither appears, the results panel says so. [See how ranking works](#how-search-works).

> [!NOTE]
> Search looks for exact words in one file at a time. Run OCR separately for image-only scans. The app keeps no document library or query history. Use trusted PDFs on a trusted computer and keep the API local.

## Quick start

Use Python 3.13 and Docker Compose. For native development also install Node.js 24 with npm. Start at the repository root. If you need a checkout, clone it first.

```sh
git clone https://github.com/manikantbindass/NEXUS-AI-Personal-Intelligence.git
cd NEXUS-AI-Personal-Intelligence
```

For the Phase 2 preview, use `git switch codex/phase-2-foundation`. Generate a local `.env` **once**. The script refuses to replace an existing file. Keep its encryption key private and stable.

```sh
python scripts/init_env.py
docker compose up --build
```

Compose provisions PostgreSQL on a named volume, migrates it, and starts the API and web app. Open [NEXUS AI](http://127.0.0.1:3001), select **New here? Create an account** and register with a 12–128 character password. Use the exact loopback address for the session cookie. Stop with `docker compose down`. Removing the database volume also removes your accounts and tasks.

### Native development

Generate the same `.env` once and start only the database with `docker compose up -d --wait db`. Alternatively, follow the [existing PostgreSQL setup and migration guide](docs/setup/local-development.md). Leave the Compose API and frontend stopped for this path.

**1. Start the API** in a terminal. On Windows PowerShell, run the following.

```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend/requirements-dev.txt
cd backend
alembic upgrade head
python -m uvicorn app.main:app --host 127.0.0.1 --port 8015 --no-access-log --no-proxy-headers
```

<details>
<summary>macOS or Linux</summary>

```sh
python3.13 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements-dev.txt
cd backend
alembic upgrade head
python -m uvicorn app.main:app --host 127.0.0.1 --port 8015 --no-access-log --no-proxy-headers
```

</details>

**2. Start the web app** in a second terminal from the repository root.

```sh
cd frontend
npm ci
npm run dev
```

**3. Open [NEXUS AI](http://127.0.0.1:3001)**, sign in and choose an unlocked PDF with selectable text. The limits are 5 MiB, 100 pages and one million normalized characters. Enter up to 200 characters of search terms. Use **Remove** to clear the chosen source and results.

Under **Tasks**, mark a task complete and choose **Review completed tasks**. Review the proposed deletion and approve or reject it within ten minutes. Edits invalidate the pending request. Under **Account**, use **Extend session** to renew the 30-minute session within its eight-hour maximum.

## How search works

```mermaid
flowchart LR
    A[Signed-in Next.js interface] --> B[FastAPI session and input validation]
    B --> C[Coordinator allowlist]
    C --> D[PyMuPDF worker]
    D --> E[Rank passages per page]
    E --> F[Cited excerpts]
```

The browser sends the selected file to the local API for each search. The worker normalizes whitespace, reads overlapping 60-word passages and counts distinct matching terms without regard to case. The best passage on each page competes for five result slots. PDF page numbers start at 1 and can differ from printed page labels.

The match count measures word overlap. It cannot establish whether a passage answers a question or whether a claim is true. See the [search contract and target architecture](docs/architecture/system-design.md).

## Agent roadmap

Only the research capability is active. The remaining registry entries describe planned agents. Tasks and approvals are manual.

| Agent | Example task | Availability |
| --- | --- | --- |
| **Research and knowledge** | Find pages that mention `inflation outlook` and show the source passages. | **Local search** |
| **Career intelligence** | Compare a resume with entry-level roles in India, flag missing skills and keep the original listing links. | Planned |
| **GATE preparation** | Turn mistakes from a mock test into a revision plan. Keep official previous-year questions separate from generated practice. | Planned |
| **RBI Grade B** | Summarize a policy release with its source, publication date and the period each figure covers. | Planned |
| **Developer intelligence** | Review the week's GitHub changes, find gaps in test coverage and suggest portfolio improvements. | Planned |
| **Email intelligence** | Identify an interview invitation, extract its deadline and prepare a reply for review. | Planned |
| **Personal productivity** | Fit study blocks around commitments and compare planned hours with completed sessions. | Planned |

### How the agents will work together

The coordinator will select the relevant agent, share only the context it needs and check the sources it returns. For an interview-planning request, the planner may need a deadline and the length of a session. The rest of the email can stay private.

Before sending mail, submitting an application, changing a calendar event or pushing code, the proposed approval center will show the target, affected data and exact change. Approval will expire and permissions will be checked again at execution. See the [security model](docs/security/security-model.md).

## Deployment checklist

**2 of 10 steps verified · 20%** &nbsp; `██░░░░░░░░`

This tracks the project's setup on this branch. Unchecked items are optional or pending verification. You can run the [local version](#quick-start) without any cloud setup. Completing a personal account connection does not grant the NEXUS app access to that account.

- [x] **01 · Create the GitHub repository.** [NEXUS AI](https://github.com/manikantbindass/NEXUS-AI-Personal-Intelligence) is accessible from Codex.
- [ ] **02 · Create a Dot, if available.** Open [Dots](https://chatgpt.com/dots) and configure a personal workspace named NEXUS Intelligence.
- [ ] **03 · Connect Gmail.** Start with read-only access. Review drafting permissions separately and require approval before sending.
- [ ] **04 · Connect Google Calendar.** Review the calendars in scope and start with availability checks.
- [ ] **05 · Check Drive access.** Use an available connector or plan a separate, narrowly scoped Drive API integration.
- [ ] **06 · Configure [Codex Cloud](https://chatgpt.com/codex).** Select the repository, install dependencies, configure setup scripts and review network access.
- [x] **07 · Run Phase 1.** Document the architecture, build the local Research Library and verify search in desktop and mobile layouts.
- [ ] **08 · Prepare cloud services.** Choose database and hosting plans once storage and authentication are ready. Keep Redis local initially.
- [ ] **09 · Implement integrations.** Add one provider at a time using [Google OAuth](https://developers.google.com/identity/protocols/oauth2) where applicable. Test denied and revoked access.
- [ ] **10 · Deploy and test.** Verify login, data isolation, approvals, scheduled jobs and recovery in staging before a production release.

## Student budget

Phase 2 runs on local PostgreSQL without a paid API or hosting plan. Check current limits before provisioning a service.

| Component | Start here | Revisit when |
| --- | --- | --- |
| GitHub and Next.js | Use the existing repository and run the frontend locally. | You need a shared preview. |
| Codex and Dots | Use the access already available on your account. | A specific workflow requires cloud execution. |
| PostgreSQL and pgvector | Evaluate [Supabase](https://supabase.com/) and its free tier if eligible. | Users need saved documents and private search indexes. |
| Redis and workers | Run Redis locally in Docker when scheduled tasks arrive. | Jobs must run while the laptop is offline. |
| Frontend and API hosting | Compare [Vercel](https://vercel.com/) and [Render](https://render.com/) plans for their respective workloads. | Authentication, network controls and recovery tests are ready. |
| AI APIs | Keep model calls off for keyword search. | A retrieval experiment needs a model. Set a usage cap and budget alerts first. |

## Local API

| Endpoint | Contract |
| --- | --- |
| [`GET /health`](http://127.0.0.1:8015/health) | Returns `{"status":"ok"}` when the API is listening. |
| `POST /v1/auth/{register,login,refresh,logout,password}` | Register or sign in, rotate or revoke a session, or change a password. |
| `GET / PUT /v1/profile` | Read the signed-in account or update its display name and IANA time zone. |
| `/v1/tasks` and `/v1/tasks/{id}` | List, create, read, patch and delete owned tasks. |
| `GET /v1/agents` and `GET /v1/agents/{key}` | Read the shared capability registry. |
| `/v1/approvals` and `/v1/approvals/{id}` | Create and inspect owned cleanup requests. POST to `/{id}/decision` to approve or reject. |
| `POST /v1/research/search` | Send raw PDF bytes with `Content-Type: application/pdf`. Use percent-encoded UTF-8 values for `X-Filename` and `X-Query`. Returns filename, page count, distinct term count and citations. |
| [`GET /openapi.json`](http://127.0.0.1:8015/openapi.json) | Machine-readable request and response schemas. |

Use a cookie-aware client. Every write requires `X-Nexus-Request: 1`. Only registration, login, liveness and the schema are public. See [API examples, configuration and errors](docs/setup/local-development.md).

## Verification

Activate the Python environment first and keep PostgreSQL running with the non-superuser database owner. Stop running development servers before browser tests. Both suites use separate temporary schemas. Each block starts at the repository root.

```sh
cd backend
alembic upgrade head
alembic check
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

Read [AGENTS.md](AGENTS.md) before editing. Use a feature branch, include tests and documentation, and open a pull request with check results. Phase 3 retrieval and orchestration require separate approval.

<p align="center">
  <a href="#nexus-ai">Back to top ↑</a> &nbsp; · &nbsp;
  <a href="docs/roadmap/implementation-roadmap.md">Implementation roadmap</a> &nbsp; · &nbsp;
  <a href="LICENSE">MIT license</a>
</p>

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/nexus-footer-still.png">
  <img src="docs/nexus-footer.svg" width="100%" alt="">
</picture>
