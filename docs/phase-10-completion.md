# Phase 10 · GitHub and Developer Intelligence

**Local implementation** on `codex/phase-10-developer-intelligence`, based on Phase 9 commit `f10d3fd`. GitHub responses in these checks were simulated. No GitHub account was connected to NEXUS for this report.

## 1. Features

Developer Intelligence now combines the original portfolio and coding tasks with an optional read-only GitHub App. Users select repositories, inspect timestamped profiles and sampled commits, compare earlier recommendations, record a current phase and blockers, and track individual milestones. The workspace shows open issues, pull requests, deployment status, dependency alerts and CI history where available.

The existing Assistant resolves saved repository references under the signed-in owner. Knowledge queries can accompany the developer tool. A Codex task uses selected project data, matching README and earlier analysis passages, and optional references from one Knowledge collection. The user reviews the exact prompt before the copy action is enabled. Status and reports are entered manually.

## 2. Files

| Area | Added or modified |
| --- | --- |
| [Backend package](../backend/app/developer) | New __init__, client, github, diagnostics, analysis, service and api modules |
| Backend integration | app/main.py, dashboard.py, models.py, google/sync.py and orchestration/agents.py, chat.py, plan.py |
| Storage and tests | [Migration 0009](../backend/migrations/versions/0009_developer.py), [developer tests](../backend/tests/test_developer.py), tests/test_workspace.py |
| [Dashboard](../frontend/app/center/developer) | New index, project, evidence, types and CSS files, [OAuth return page](../frontend/app/github-return/page.tsx) and [browser test](../frontend/tests/developer.spec.ts) |
| Frontend integration | app/api.ts, dashboard.tsx, layout.tsx and center/data.tsx, overview.tsx, records.tsx, workspace.tsx |
| Configuration | Root .env.example and compose.yaml. No additional package installation for this phase. |
| Documentation | README, [implementation plan](phase-10-plan.md), [integration guide](github-setup.md), architecture/system-design, architecture/orchestration, security/security-model, setup/local-development, roadmap/implementation-roadmap, this report and two screenshots |

## 3. Storage

Revision 0009 creates git_repositories, git_records and git_handoffs. Each has a forced owner policy, bringing the tested count to 34. Composite keys keep dependent records with their repository owner. Credentials and pending authorization use the encrypted integrations table. The project uses keyed encrypted records for snapshots, issues, pulls, findings, runs, alerts and milestones. Each handoff stores its approval state and latest report. Audit events reference local IDs. [Storage details](architecture/system-design.md#phase-10-developer-intelligence)

## 4–5. Authentication and permissions

GitHub App user authorization uses state, S256 PKCE, a short-lived HttpOnly callback proof, a live initiating session and expiring credentials. Install on selected repositories with read-only metadata, contents, issues, pull requests and Actions. Checks, deployments and Dependabot reads are optional. The only GitHub mutation supported is the account owner's explicit grant revocation during disconnect. [Permission table and revocation instructions](github-setup.md)

## 6. Repositories and test inputs

- Backend fixtures use a generated installation and `studio/atlas` responses through an HTTP mock. The tests cover refresh, ciphertext storage, callback state and replay, authorized selection, denied reads and modifications across users, rate limits, provider errors and removal.
- The browser fixture uses `sample-lab/atlas` under a simulated account. Browser tests intercept GitHub-specific NEXUS routes. The legacy command-center test also visits the disconnected view using the local API.
- No live provider request was verified as successful. An early test used a client outside the intended mock and received a denial with a generated test token. The code now resolves the shared transport at call time. No real authorization or repository data was used.

## 7. Endpoints

[Complete route table](github-setup.md#api) covers account connection, callback, choices, repository selection, detail, refresh and removal, project settings, milestones, PR review, alert acknowledgement, prompt creation, decisions and reports. Signed delivery uses `POST /hooks/github`. All private endpoints use the existing session. The existing workspace dashboard includes connection and unread counts.

## 8–10. Verification

| Check | Observed result |
| --- | --- |
| Native database regression | 145 passed, one optional pgvector test skipped. OCR and MiniLM enabled. One existing Starlette TestClient deprecation warning. |
| Final backend regression | All 146 tests passed in 156.09 seconds against PostgreSQL 17 with pgvector 0.8.7, English OCR and optional MiniLM available. No skips. One existing Starlette TestClient warning. |
| Ruff, formatting, mypy | Passed. 92 files checked for formatting and 82 Python source files type checked. |
| Alembic | Upgraded the local development database to 0009. Isolated migration test includes downgrade to base, re-upgrade and schema comparison. |
| ESLint, TypeScript and Next.js production build | Passed. |
| Browser suite | All 26 checks passed on the final production-build run in Chrome, 13 desktop and 13 phone. Both developer screenshots were refreshed. |
| Compose | Default and pgvector configurations checked. PostgreSQL container exercised. Full API and web container startup not tested in Phase 10. |

An intermediate rerun failed at API import after adding project context retrieval. Moving the row type definition before its first use fixed startup. The final suites above ran with the correction.

**Review** — An added discarded exception was located at line 11. Other fixtures checked transport settings, blocking work, an unfinished marker, absent test paths and a cache-related review prompt. Results contain a reason and evidence. These are candidate review points. No repository code was run by the analyzer.

**Monitoring** — Two simulated failures of the same branch and workflow produced a repeat count of two and a duration of 120 seconds. A check annotation produced an assertion explanation without returning its sensitive test value. Optional job-log classification used a simulated redirect and reader. Tests also exercised a deployment status, a dependency advisory, signature rejection, valid delivery, scheduled refresh and alert deduplication.

**Approvals** — Tests denied changed prompt digests, expired tasks, replay, another user's decision and reports before approval or after rejection. Approved tasks accepted a manual completion report. The tests checked unavailable issue writes, merges and comments, a blocked Assistant command, and withdrawal of repository references from chat after disconnect.

## 11. Screenshots

[Desktop](developer-desktop.png) · [Phone](developer-phone.png)

![Developer Intelligence using simulated repository and workflow responses](developer-desktop.png)

## 12. Known limits

The repository profile uses bounded REST samples and documentation indicators. Static checks and local embedding similarity are not a general-purpose code reasoning model. The review cannot certify correctness, test coverage or security. Diff truncation and missing permissions can hide important context. Only GitHub advisory evidence supports dependency warnings. Issue priorities and duplicate matches require review.

The poller runs in the API process. A failed refresh retains the last successful snapshot. GitHub revocation does not itself erase local history. A repository moving between selection pages can require reselection. The current version retains five profile snapshots and the latest state of each handoff, without a separate external execution log. Consecutive webhook duplicates coalesce. Other replays may request a bounded refresh.

## 13. Setup

Follow the [upgrade instructions](setup/local-development.md#phase-10-upgrade) and [GitHub App setup](github-setup.md). Retain the existing database and encryption key. Configure GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET only on the server. GITHUB_WEBHOOK_SECRET and GITHUB_READ_JOB_LOGS are optional. Run migrations, start the API and web app, sign in and open Developer Intelligence. Existing local projects work without an app registration.

## 14. Remaining verification

Use a dedicated test installation and selected test repository to validate real consent, refresh, repository permissions, job diagnostics, inbound delivery, revocation and provider failure behavior. Exercise the full Compose stack and longer unattended monitoring separately. No remote publication, GitHub Actions run for this branch, merge, deployment or Phase 11 work was performed.
