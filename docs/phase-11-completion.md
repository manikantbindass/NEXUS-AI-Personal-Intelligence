# Phase 11 · Autonomous workflows and scheduling

**Implemented and verified locally** on `codex/phase-11-workflow-engine` from Phase 10 commit `b950c7c`. [Implementation plan](phase-11-plan.md) · [User and operator guide](workflows.md) · [Roadmap](roadmap/implementation-roadmap.md)

## 1. Features

The command center now includes an ordered visual step editor, nine opt-in starters, a server scheduler, event subscriptions, saved reports, per-step inspection, retries, cancellation, notifications and exact-action review cards. Draft, active and paused definitions are separate from running, waiting for approval, completed, failed and cancelled executions. Owners can revise a routine without rewriting an execution already in progress.

## 2. Changed files

| Area | Added or modified |
| --- | --- |
| [Workflow package](../backend/app/workflows) | Added `__init__.py`, `contracts.py`, `engine.py`, `events.py`, `agents.py`, `worker.py` and `api.py` |
| Backend integration under `backend/app` | Modified `main.py`, `database.py`, `models.py`, `guards.py`, `dashboard.py`, `career/discovery.py`, `developer/service.py`, `google/sync.py`, `knowledge/api.py` and `knowledge/worker.py` |
| Storage and tests | Added [migration 0010](../backend/migrations/versions/0010_workflow_engine.py) and [workflow tests](../backend/tests/test_workflows.py). Updated `backend/tests/test_workspace.py` and `backend/tests/browser_suite.py` |
| [Dashboard](../frontend/app/center/workflows) | Added `index.tsx`, `builder.tsx`, `inspect.tsx`, `types.ts`, `workflows.css` and [Playwright coverage](../frontend/tests/workflows.spec.ts). Updated `frontend/app/center/data.tsx`, `dashboard.tsx` and `layout.tsx` under `frontend/app` |
| Configuration and guides | Updated `.env.example`, `compose.yaml`, `README.md`, `docs/architecture/system-design.md`, `docs/roadmap/implementation-roadmap.md`, `docs/security/security-model.md` and `docs/setup/local-development.md`. Added the plan, `docs/workflows.md`, this report and the four previews below. |

## 3. Database changes

Revision `0010` adds `workflows`, `workflow_versions`, `workflow_runs`, `workflow_events` and `workflow_notices`. All five use forced owner policies. Encrypted definitions contain steps and timing rules. Encrypted execution checkpoints keep agent records, approval details, report text and step history together. Composite references and occurrence, event and notice uniqueness constraints protect ownership and prevent duplicate publication. The previous development database was left unchanged.

## 4. Engine architecture

The [coordinator](../backend/app/workflows/engine.py) accepts up to twelve allowlisted steps with backward dependencies. It selects one to three eligible reads, commits a lease, runs the reads concurrently and verifies the lease before publishing. Only the comparison step receives previous career evidence. Conditional branches use the presence of sources. A late result cannot write through an invalidated lease. [Architecture diagram](architecture/system-design.md#phase-11-workflows)

## 5. Scheduling infrastructure

The existing FastAPI lifespan runs a PostgreSQL poller by default. A dedicated process is available. Manual, daily, weekly, monthly, multiple-time custom and event triggers share the queue. Missed slots coalesce into one catch-up run. One real wall-clock check scheduled a two-step routine for 10:55 Asia/Kolkata in the disposable database. The worker loop ran without a browser, completed exactly one scheduled execution, stored one report notice and advanced the next occurrence.

## 6. Time zones

Every starter defaults to Asia/Kolkata. The scheduler uses IANA zones and persists UTC due times. Tests cover local conversion, custom weekdays, a missing monthly date, the New York spring gap and the repeated autumn hour. The first occurrence wins on a repeated hour.

## 7. Agents

All nine templates completed on an isolated account with optional providers disconnected. Morning, career, technical, evening and tomorrow routines are joined by Monday career, Wednesday exam, Friday project and Sunday weekly reports. They reuse Gmail and Calendar summaries, career matching, GATE revision, RBI evidence and study records, saved references, private Knowledge citations, Developer Intelligence snapshots and task planning. A simulated board verified ingestion, skill gaps and duplicate suppression. A generated document verified live citation lookup, deletion and inert embedded instructions.

## 8. Events

Google sync, GitHub repository refresh, document upload and indexing, job discovery, review creation and workflow failure feed the internal event inbox. The existing GitHub signature boundary stays in place. Events carry a kind and fingerprint, without executable provider content. Tests exercised duplicate receipt handling, upload and index events, new career records, a failed dispatch routed to the dead-letter state and manual redelivery. Event-driven runs cannot generate recursive failure or approval triggers. Live webhook and account delivery were not tested.

## 9. Approvals

Tests covered another owner's denial, an altered fingerprint, approval, rejection, expiry and replay. An approved task was created once. A separately approved archive queued an encrypted Knowledge upload. A simulated Google account produced a pending email review and no send request. A second email request for the same report was denied. The existing Google executor retains its own final approval and provider checks.

## 10. Recovery and regression results

| Check | Observed result |
| --- | --- |
| Ruff lint and format, mypy | Passed. 101 formatted files and 90 typed source files checked. |
| PostgreSQL and Alembic | Upgraded from 0009 to 0010. No schema drift. The suite exercised upgrade, downgrade to base and re-upgrade in a temporary schema and checked 39 forced owner policies. |
| Backend | 161 passed, zero skipped. Includes 15 workflow cases and the earlier regression suite. One existing Starlette warning about the httpx TestClient dependency. |
| Frontend | ESLint, TypeScript and production Next.js build passed. |
| Chrome | 28 passed across desktop and phone. Each viewport exercised 14 tests including workflow creation, pause, resume, execution, review, report inspection and marking a notice read. |
| Compose | Default and isolated pgvector configurations validated. PostgreSQL ran in Docker. API and frontend ran natively. The full Compose image build was not run. |

The recovery tests covered concurrent claims, worker lease expiry, successful recovery, discarding stale results, cancellation, timeout errors, blocked dependents and manual retry without rerunning completed steps. The job fixture initially expected a capitalized skill while matching uses normalized lowercase. The corrected assertion verifies both skill presence and duplicate suppression. The first browser batch reached the existing local IP limit. Rebalancing the isolated test batches resolved it without changing the rate limit.

Verification used a disposable pgvector database, English OCR data at `.venv/tessdata/eng.traineddata` with `TESSDATA_PREFIX` set to its directory, and the local MiniLM `model.onnx` and `tokenizer.json` under `.venv/minilm` via `NEXUS_EMBED_MODEL_DIR`. Provider tests used local fixtures. [Reproduction commands](../README.md#verification)

## 11. Notifications

In-app report, approval and high-priority failure notifications were exercised. Coverage includes read state, cross-account denial, preference suppression, one notification after recovery and a Google review prepared once. Actual email delivery remains unverified.

## 12. Screenshots

Captured with Chrome using generated accounts and a test task. No private provider account was used.

| Desktop | Phone |
| --- | --- |
| [Template library](workflows-library-desktop.png) | [Template library](workflows-library-phone.png) |
| [Two-step editor](workflows-builder-desktop.png) | [Two-step editor](workflows-builder-phone.png) |

## 13. Local setup

Keep your existing root `.env` and encryption key. Back up PostgreSQL, stop the old API, activate the virtual environment and run `alembic upgrade head` then `alembic check` from `backend`. Start the [API and web app](../README.md#native-development). Open [Workflows](http://127.0.0.1:3001/#workflows), select a template, save the draft and activate it. Keep the database and poller online. No starter was activated in your personal account.

## 14. Environment

The only new variables are `NEXUS_WORKFLOW_WORKER` (default 1) and `NEXUS_WORKFLOW_SECONDS` (default 5). No new dependencies or paid services are required. To separate scheduling, disable the embedded poller on the API and run `python -m app.workflows.worker` from `backend` with the same database and encryption settings. [Worker operations](workflows.md#worker-operations) · [API](workflows.md#api)

## 15. Known limits

- The editor uses numbered steps and dependency controls. There is no drag-and-drop canvas. Conditions check cited evidence. Reports use deterministic tools and available data. They do not conduct general live web research.
- Career trends describe saved records. Completed task counts use the last update time. Reports may preserve prior summaries after disconnection. Review the [data boundaries](security/security-model.md#scheduled-work-and-approvals).
- Jobs use per-step deadlines. A timed-out read can continue in its thread until it returns. The execution lease prevents late publication. Cancellation cannot undo a completed action. Local notification history and events currently have no automatic retention policy.
- The poller visits owners sequentially. High-volume operation, long outages, day-long schedules, real process crashes, hosted recovery and the standalone service under a supervisor have not been load-tested.
- No unattended external actions are available. Emails require individual Google review. Live OAuth grants, external email delivery and GitHub webhook delivery were not verified in this phase.

## 16. Remaining work and approval boundary

Review the screenshots and workflow behavior, then verify optional sources with authorized test accounts before relying on automated reports. Capacity testing, backup and restore drills, retention rules and deployment hardening remain open. Phase 11 is local. No push, remote pull request, merge, deployment or Phase 12 work was performed for this phase.
