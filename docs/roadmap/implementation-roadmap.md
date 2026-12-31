# Implementation roadmap

The starting repository contained a license and a title. This roadmap defines the scope of each phase. Start each major phase only after owner approval.

| Phase | Deliverable | Exit criteria |
| --- | --- | --- |
| **1 · Local research** | Next.js Research Library, FastAPI coordinator, read-only PDF search, cited excerpts, local development and CI | A user can find and verify real passages. Empty, malformed, oversized and unsupported inputs produce honest results. Test both desktop and mobile. |
| **2 · Local foundation implemented** | PostgreSQL, SQLAlchemy, Alembic, accounts and sessions, owner policies, profiles, task CRUD, registry, encrypted credential fields, audit records and a local approval center | Local tests cover isolation, migration round trips, session revocation, approval rejection, expiry, changed tasks and replay. Broader readiness work remains below. |
| **3 · Command center implemented locally** | Responsive dashboard, search, themes, study analytics, private job and project tracking, reference catalog, local calendar, approvals, audit and settings | Verify navigation, loading, failures, mobile and tablet layouts, persistence, validation and authorization. Live feeds remain disconnected. |
| **4 · Central AI orchestrator implemented locally** | Private chat, typed tool registry, local agent routes, sequential and parallel plans, durable run status and expiring task reviews | Local tests cover isolation, bounded retries, disabled tools, untrusted content, approval enforcement, cancellation and recovery. Provider tests use simulated responses. |
| **5 · Google integration implemented locally** | OAuth, Gmail summaries, calendar intelligence, local scheduling, agent tools and exact-action approvals | [Local verification](../phase-5-completion.md) uses simulated Google responses. [Live consent and test-account checks](../google-setup.md#live-verification-checklist) remain open. |
| **6 · Career Intelligence implemented locally** | Versioned resumes, Greenhouse and Lever discovery, explainable matching, application timelines, Gmail evidence, interview practice and scheduled reports | [Verification report](../phase-6-completion.md) covers real board imports and isolated tests. Live Gmail and long-running scheduling remain unverified. |
| **7 · GATE Preparation implemented locally with limited paper coverage** | Exam profiles, versioned study maps, tutor, 2026 paper index, timed practice and mocks, revision, reports and dashboard | [Phase 7 report](../phase-7-completion.md) describes coverage and tests. Additional papers, deeper course content and live Google verification remain open. |
| **8 · RBI and financial intelligence implemented locally with partial source access** | Financial release history, selected public checks, indicator comparisons, Grade B exercises, scheduled reports and alerts | [Phase 8 report](../phase-8-completion.md) and [source coverage](../financial-sources.md). Direct RBI reads remain blocked in the verification environment. |
| **9 · Knowledge Intelligence implemented locally** | Owner-scoped documents, offline indexing, OCR, hybrid search, source inspection and specialist routing | [Verification and limits](../phase-9-completion.md). PostgreSQL array and pgvector results matched on a small fixture. Broader evaluation, scale testing and full container verification remain open. |
| **10 · Developer Intelligence implemented locally** | Read-only GitHub App, repository snapshots, issue and PR review, Actions monitoring, project tracking and manual Codex handoffs | [Verification and limits](../phase-10-completion.md). Live OAuth, provider permissions and webhook delivery remain unverified. Repository writes and automatic Codex execution are unavailable. |
| **11 · Workflows and scheduling implemented locally** | Nine starters, visual editor, PostgreSQL scheduling, event fan-out, saved reports, approvals and notifications | [Local results and limits](../phase-11-completion.md). Live provider checks, sustained load and hosted operations remain open. |
| **Future · Mail and planning** | Drive and broader planning | Protect unrelated email content, verify action-specific approvals and respect availability. |
| **12 · Implemented locally, release blocked** | Restricted hosted configuration, readiness, permissions, quotas, operations, restore drill and gated release scripts | [Evidence and remaining gates](../phase-12-completion.md). Staging and production require separate authorization and validation. |
| **Pending · Hosted release** | Hosted notifications, rate limits, operations and cloud deployment | Complete accessibility, loaded-system, end-to-end, security and recovery tests. Review secrets, cost limits, monitoring, rollback and production approval. |

## Exam practice · local implementation

- Added syllabus references, preparation guidance and daily time splits to the planner. Added six-question sample PDFs, optional keys and timed practice.
- Added private note-based prompts, scheduling, answer review and objective scoring through migration 0013. The UI shares locally bundled typography and updated light and dark colours.
- Remaining work includes wider exam-specific authoring and review against current notices. Scans need separate OCR. Written answers require self-review. Deployment and hosted migration are pending.

## Exam Hub · local extension

The [Exam Hub](../exam-hub.md) adds Indian and international school, university, professional and recruitment preparation. Features include destination preferences, institution filters, selected source summaries, personal syllabi, editable schedules, study scores and private calendar integration. Existing GATE and RBI tools remain separate. Current-year notices, complete syllabus verification and exam-specific question banks for every track remain open. No release is implied by this entry.

## Phase 12 boundary

The existing agents, local registration, PDF search, workflow engine and schema remain available. Automated local checks include a PostgreSQL restore and a timed workflow. Remaining work includes managed database and recovery verification, live integration consent, parser isolation, long-run load and accessibility reviews, alert delivery, release rehearsal and rollback. No public URL is available.

## Provisioning order

Use [local development](../setup/local-development.md) first. After approval, follow [operations](../operations.md) to configure isolated infrastructure, role grants, keys, backups, monitoring and staged release checks. Configure [GitHub](../github-setup.md) and [Google](../google-setup.md) only for the capabilities needed. Existing PostgreSQL workers need no Redis service.

[Architecture](../architecture/system-design.md) · [Security](../security/security-model.md)
