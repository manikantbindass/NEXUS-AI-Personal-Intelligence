# Phase 4 delivery report

Phase 4 extends the Phase 3 dashboard on `codex/phase-4-orchestrator`. Earlier account, task, approval and PDF APIs remain available. The Assistant is the thirteenth dashboard view.

## What changed

- [Planning](../backend/app/orchestration/plan.py) classifies text, checks action policy and builds typed steps with dependencies and a closed tool registry.
- [Specialists](../backend/app/orchestration/agents.py) use account-scoped data. Six agents have local capabilities. Email is a disconnected interface. The [capability table](architecture/orchestration.md#capability-boundaries) describes the exact boundaries.
- [Execution](../backend/app/orchestration/execution.py) records progress and outcomes, runs independent reads concurrently, gates dependent steps, handles bounded retry, cancellation and interrupted runs, and saves structured results.
- [Chat endpoints](../backend/app/orchestration/chat.py) reuse the existing conversations, messages, sessions and approvals. [Migration 0003](../backend/migrations/versions/0003_chat_runs.py) adds owner-protected execution history.
- [Optional model routing](../backend/app/orchestration/provider.py) uses the existing httpx version as a server runtime dependency. No model key is needed for local operation.
- [The dashboard](../frontend/app/center/chat.tsx) includes agent selection, saved threads, plan inspection, polled run status, cancellation, evidence and links to review specific proposed task deletions.

[Assistant screenshot](assistant.png) · [Example conversation and architecture](architecture/orchestration.md) · [Run locally](setup/local-development.md#phase-4-upgrade)

## Local verification

| Check | Result |
| --- | --- |
| PostgreSQL, migrations and FastAPI tests | 54 passed, including 34 existing tests. The Starlette test client reported an httpx deprecation warning. |
| Chrome with Playwright | 7 desktop and 7 phone cases passed. Navigation also ran at tablet width. |
| Ruff lint and format, mypy, Alembic schema comparison | Passed |
| ESLint, TypeScript and production Next.js build | Passed |
| Compose configuration validation | Passed |

The browser tests cover multi-agent planning, thread persistence after reload, rejected deletion, blocked sending, account renewal and login, dashboard navigation, input errors, task operations, study tracking and real PDF search. The combined run previously exhausted the loopback rate limit. The final runner launches a fresh server per viewport with the same production limits. The backend suite covers authorization, cross-account access, untrusted content, disabled tools, race conditions, quota enforcement, simulated timeouts, retries and malformed model output.

## Remaining limits

External integrations, resume parsing, authoritative live policy answers, generative RAG and model-written answers are unavailable. The optional model only suggests agent names for unclear instructions. Provider tests use simulated HTTP responses. No live API call, billing behavior, hosted deployment, cross-browser compatibility or Phase 4 GitHub Actions run was verified. The background runner is process-local. It records interrupted work as failed when checked after the lease expires. The current chat history has no automated retention policy.

The supported review action is deletion of a specific snapshot of completed local tasks. Chat cannot approve that proposal or perform any external mutation. No Phase 5 work or production deployment is included.
