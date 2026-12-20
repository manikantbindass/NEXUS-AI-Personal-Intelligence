# Implementation roadmap

The starting repository contained a license and a title. This roadmap defines the scope of each phase. Start each major phase only after owner approval.

| Phase | Deliverable | Exit criteria |
| --- | --- | --- |
| **1 · Local research** | Next.js Research Library, FastAPI coordinator, read-only PDF search, cited excerpts, local development and CI | A user can find and verify real passages. Empty, malformed, oversized and unsupported inputs produce honest results. Test both desktop and mobile. |
| **2 · Identity and ownership** | SQLAlchemy, PostgreSQL with pgvector, migrations, users, sessions, roles, row-level policies, run history, audit records and approval center | Verify cross-user isolation, migration rollback, backup restore, revoked scopes, rejected and expired requests, changed payloads and replay resistance. |
| **3 · Retrieval and orchestration** | Private storage, OCR, document metadata, hybrid search, reranking, provider adapters, typed tool selection and evidence checks | Evaluate on a labeled corpus. Enforce source filename, page where available, excerpt, confidence and source URL where applicable. Abstain on missing evidence. Test injection and provider outages. |
| **4 · Study and finance** | GATE syllabus by year and discipline, previous papers, generated MCQs, numerical practice, mocks, mistakes, revision and analytics. RBI Grade B research, descriptive answers, MCQs and daily and monthly reports | Verify provenance of official questions and separation from generated practice. Track RBI, SEBI, NABARD, government schemes, Budget, Economic Survey, IMF and World Bank sources with publication dates, event dates and reference periods. |
| **5 · Career and engineering** | Resume and job parsing, skill gaps, matching, interview prep, companies and application tracking. GitHub OAuth, commits, PRs, issues, quality, coverage, README and portfolio review | Deduplicate sourced listings, preserve original URLs and published salary only. Target 0–2 years across web, Java, API, AI, RAG and blockchain roles in India and relevant international markets. Test invalid grants and failed imports. Keep Codex tasks user-directed and prohibit automated submissions or merges. |
| **6 · Mail and planning** | Read-only Gmail, Google Drive and Calendar grants, thread classification, interviews, academic notices, drafts, action items, tasks, study hours and weekly reviews. Redis, Celery and Beat | Protect unrelated email content, verify action-specific approvals, respect availability and timezone, test collisions, duplicate runs, retries and missed schedules. |
| **7 · Hosted release** | Integrated dashboard, charts, notifications, settings, rate limits, operations and cloud deployment | Complete accessibility, loaded-system, end-to-end, security and recovery tests. Review secrets, cost limits, monitoring, rollback and production approval. |

## Provisioning order

Phase 1 needs Python, Node and local ports, or Docker Compose. No vendor credentials are required. Later phases need a database and migration identity, session and encryption keys, private storage, model and embedding configuration, OAuth applications with narrow scopes, permitted job and publication sources, Redis, deployment accounts, TLS and backup infrastructure. Select providers and retention periods before introducing private persistence.

[Architecture](../architecture/system-design.md) · [Security](../security/security-model.md)
