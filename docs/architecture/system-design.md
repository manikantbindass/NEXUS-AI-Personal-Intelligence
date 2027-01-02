# System design

[Overview](../../README.md) · [Security model](../security/security-model.md) · [Delivery plan](../roadmap/implementation-roadmap.md)

## Exam Hub

The [Exam Hub](../../frontend/app/center/exams) is an authenticated dashboard module at `/#exams`. A typed catalogue and a deterministic client planner prepare a visible draft. No model, publisher fetch, scheduled job or external calendar runs when choosing a track. The user explicitly saves the preview.

The learning profile reads completed study entries from the dashboard. Billing counts accepted subscription payment events in the signed-in account’s audit history. The optional international contact number uses a dedicated encrypted storage record under the existing integration owner policy. Only `GET /v1/profile/contact` returns the saved value and `PUT /v1/profile/contact` updates or clears it. It cannot authorize sign-in or recovery.

A plan revision sends the original subject and a snapshot of up to 14 session IDs, dates, titles, kinds and minutes. The server locks the matching owner rows and validates the snapshot, preserving completed, scored and test entries. The replacement, overlap check and audit events share one transaction. No schema migration is required.

`POST /v1/dashboard/exam-plans` receives an exam name, minutes and 1–14 ordered session drafts. The existing session guard enforces owner access. The API locks the owner's profile for the transaction, checks the start date in that profile's time zone and rejects overlapping study plans for the same exam subject. A scheduled paper may share a plan date. The API commits the study entries and their audit events together. A rejected batch saves no sessions. Existing study editing, dashboard refresh, accuracy summaries and the private calendar share the same rows.

### Exam practice

The [practice guide](../exam-hub.md#practice-papers) describes the original question sets, shared drills and editable syllabus prompts. A client-side generator selects sentences from reviewed notes. Quick practice stays in memory. The PDF endpoint accepts only bounded question data, escapes the text and renders it in a time-limited process. The file reader reuses the career parser in extraction-only mode. No applicant data is inferred and the original bytes are discarded.

Migration `0013` adds optional `test_time` and encrypted `exam_paper` columns to the existing row-protected study entries. Ordinary sessions omit the time and continue to use the study editor. The dashboard reads lightweight metadata. Only an owner-scoped test lookup loads the paper and responses. Access to this self-study answer key is intentional. This is unsuitable for proctored assessment.

The test booking route locks the profile, checks the local date and rejects simultaneous starts. The API locks the study row on submission, rejects future days and duplicates, validates response counts and scores objective questions against the stored snapshot. Written-only submissions become completed study sessions. The normal study update route rejects changes to scheduled papers. The study delete route handles confirmed removal.

### Catalogue and personal syllabi

Regional, international and shared exam data load with the dashboard module. The country picker filters study content without changing authentication or inferring location. The existing locked preferences update saves an optional two-letter destination. Personal syllabi reuse owner-scoped bookmarks with the General category, Personal notes kind, institution source and a country tag. They follow existing bookmark retention, access and audit rules. Submitted text cannot introduce trusted authority links or replace a curated summary. Saving a syllabus uses no external provider or model.

See [coverage, editing and verification](../exam-hub.md) for the grouping convention, official directories and scope.

## Phase 12 hosted profile

Local development stays on loopback. The separate [hosted stack](../../compose.hosted.yaml) has one public origin per environment. It has not been deployed.

```text
Browser → TLS edge (Caddy) → Next.js web → private API profile read
                         ↘ /v1/*, /hooks/github, /health, /ready → FastAPI
                                                                  ↓
                                       scheduler + six workers → PostgreSQL 17
                                       operator migration job → same DB, distinct role
```

The edge rewrites client IPs, limits bodies and hides internal metrics. The hosted browser uses relative URLs. Server rendering validates the cookie format, forwards only the session token to a fixed private endpoint and redirects unsigned visitors to login. The API still authorizes every request. Pages are dynamic to support [per-response CSP nonces](https://nextjs.org/docs/app/guides/content-security-policy). The web container needs no database or OAuth secrets.

Use a single API process. Five periodic integration and study loops, the document indexer and the workflow poller report progress. PostgreSQL provides ownership policies, durable queue state, leases and checkpoints. The API bounds pool wait, connection and SQL time. On shutdown it signals pollers and waits up to 75 seconds before cancelling outstanding tasks. Blocking thread work can outlive cancellation. Worker status measures polling progress and cannot establish provider availability.

The dashboard aggregates owner-scoped counters in SQL. Account preferences narrow specialist access in chat and workflows. Model opt-ins use the existing audit ledger and owner lock. The original-document budget is checked under the profile lock. No Phase 12 migration is required. The operational schema gate expects 0010 and must change with the next migration.

See [operator procedures](../operations.md), the [pre-change audit](../phase-12-audit.md) and [verification matrix](../phase-12-completion.md).

## Phase 11 Workflows

The [workflow package](../../backend/app/workflows) reuses FastAPI, SQLAlchemy, the existing specialist tools and the application worker lifecycle. The local runtime uses PostgreSQL directly. Redis and Celery remain future options in the target diagram.

```mermaid
flowchart LR
    A[Manual launch] --> Q[(Unique execution)]
    B[Due schedule] --> Q
    C[Verified sync or local event] --> E[(Event inbox)]
    E --> Q
    Q --> L[Lease next eligible steps]
    L --> S[Bounded parallel reads]
    S --> P[Check lease and save results]
    P --> L
    L --> H[Owner decision]
    H -->|Approve exact step| L
    H -->|Reject or expire| X[Cancel]
    P --> R[Report or failure notice]
```

Revision `0010` adds five owner-scoped tables with forced row security. `workflows` holds lifecycle, next due time, event subscription and recent job IDs. `workflow_versions` holds encrypted immutable definitions, including ordered steps and policies. `workflow_runs` pins the version and records the occurrence key, timing, status and current lease. Its encrypted checkpoint holds step attempts, typed agent outputs, logs, approval proposals and the report. `workflow_events` records deduplicated trigger receipts and delivery state. `workflow_notices` ties priority, unread state and encrypted text to a run. Composite foreign keys keep parent and child owners aligned.

The poller locks due definitions and events, then claims work in a separate transaction. It commits a lease before dispatching reads. A new transaction checks the lease before publishing results, importing fetched jobs or producing notifications. Expired claims consume retry budget. Prior completed steps survive a retry. A pending approval suspends execution without keeping a database connection open. The owner decision performs an approved local write in the same transaction as the checkpoint. Provider writes remain outside this engine. See [operations and API](../workflows.md).

## Phase 10 Developer Intelligence

The existing FastAPI [developer module](../../backend/app/developer) owns GitHub authentication, bounded REST reads, static analysis and local project actions. Developer Intelligence retains the portfolio editor and coding tasks. The workspace bell counts unread developer alerts. The existing lifespan scheduler checks for due projects every minute.

| Storage | Purpose |
| --- | --- |
| integrations | Encrypted, short-lived OAuth proof and rotating user credentials in separate provider rows |
| git_repositories | Selected installation, page, repository ID, encrypted name, phase, blockers and monitoring state |
| git_records | Encrypted typed records keyed by repository, kind and local or upstream identifier. Five profile snapshots, current issues, open PRs, sampled runs, per-head review findings, user milestones and deduplicated notifications |
| git_handoffs | Immutable encrypted prompt, expiry, approval outcome, user-reported status and latest encrypted report |

Migration [0009](../../backend/migrations/versions/0009_developer.py) forces row policies and binds dependent rows through composite owner keys. Removing a repository cascades locally. Synchronization authorizes the installation before fetching a snapshot and commits related records together. An error leaves the last successful snapshot visible with its timestamp and failure message. A webhook updates scheduling only. The [integration guide](../github-setup.md) covers sample limits, permissions and external setup.

The handoff service ranks README and previous analysis excerpts with Phase 9 passage matching. An explicitly selected collection contributes cited document locations. No automatic ingestion copies a repository into the private library. Generated prompts are untrusted review material. No external write executor is registered.

## Phase 9 Knowledge Intelligence

The [knowledge API](../../backend/app/knowledge/api.py) reuses the session, request guard, encryption key, audit table and transaction-local owner of the other modules. The temporary single-PDF endpoint remains independent. [Migration 0008](../../backend/migrations/versions/0008_knowledge_index.py) extends knowledge_documents and adds four forced-policy tables.

| Table | Responsibility |
| --- | --- |
| knowledge_collections | Per-owner collection names. The composite foreign key prevents cross-account filing. |
| knowledge_documents | Current encrypted file, hash, version, collection, counts, status and timestamps. The original bytes load only on demand. |
| knowledge_jobs | One work record per document version with attempts, lease, source metadata, model fingerprint and processing metrics. |
| knowledge_chunks | Current passages, page or section, order, digest, model and embedding. Owner and document must match. |
| knowledge_usage | Per-owner dashboard query counts, estimated input tokens and cumulative milliseconds. No question or answer text. |

The API lifespan starts a [background worker](../../backend/app/knowledge/worker.py). A short transaction claims an uploaded or abandoned version with a row lock. Extraction and embedding run outside the transaction in cancellable processes. Publication validates the lease and version before atomically replacing chunks. Search requires both INDEXED status and the current version. Failed jobs clear old passages and expose a retry. See [retrieval and retention](../knowledge.md).

## Phase 8 financial intelligence

The existing RBI agent, dashboard, study log and report store share an owner-scoped [finance module](../../backend/app/rbi). The [Next.js workspace](../../frontend/app/center/rbi) uses the existing cookie session and mutation header. Existing personal references still use the original bookmark editor.

| Authenticated route under `/v1/rbi` | Local effect |
| --- | --- |
| GET root | Read the signed-in owner's publication versions, comparable series, reports, exercises, alerts, source state and up to ten recent banking mail leads. No publisher requests. |
| PUT `/preferences` | Replace selected year, intervals, local report time, topics and alert lead time. |
| POST `/check/{key}` | Read one fixed public feed, respect access rules and record the outcome. |
| POST `/archive` or `/imports` | Load reviewed material on demand or validate a private list of 1–20 dated publications. |
| POST `/reports` | Select dated evidence for the requested period and question. Save in the shared research report store. |
| POST `/practice` or `/practice/{key}` | Create exercises or submit a single answer. Reuse GATE objective evaluation and add a completed study entry. |

[Revision 0007](../../backend/migrations/versions/0007_financial_intelligence.py) adds three tables with forced owner policies. **finance_states** stores one configuration and last check results per owner. **financial_releases** records each immutable version and indexes the owner timeline. **finance_exercises** links to a specific version by a composite owner and release key. A submission locks the question and refuses a second answer. Earlier solutions stay attached to their original evidence.

The API lifespan polls the independent finance scheduler once a minute. Due rows are claimed with a skipping row lock. Each tick handles one due source per owner before reports. The scheduler records attempts even on publisher failure. It does not replay missed days when the API is offline. A matching report title and identical body produce no write. Changed evidence refreshes that report in place. Document histories remain independent. Alerts are derived at read time and counted in the existing notification bell.

Read [source rules and limits](../financial-sources.md) before adding adapters. This local design loads the owner's ledger to calculate comparisons. Large collections will need pagination, retention controls and incremental indexing.

## Phase 7 GATE Preparation

The [study dashboard](../../frontend/app/center/gate/index.tsx) keeps the earlier study panels. Its [authenticated router](../../backend/app/gate/api.py) uses the same origin, session, audit and owner transaction as the command center. No additional worker service or model key is required.

| Route under `/v1/gate` | Contract |
| --- | --- |
| GET root and PUT `/profile` | Load the active paper and year, or save and activate a profile. A running attempt blocks switching. |
| POST `/topics`, PUT `/progress`, POST `/planner` | Append unverified versioned topics, rate difficulty and recall, or calculate available blocks. Save selected blocks through the existing study API. |
| POST `/tutor`, `/questions`, `/notes`, `/notes/file` | Request a local explanation or add private material. DELETE `/materials/{id}` removes a saved import. |
| POST `/sessions`, GET or PUT `/sessions/{id}`, POST `/sessions/{id}/submit` | Start, resume, save or finish an attempt. A read after the deadline also finalizes it. |
| PUT `/feedback`, POST `/reports/{period}` | Bookmark, flag, resolve or refresh a daily or weekly summary. |

[Catalog](../../backend/app/gate/catalog.py) and [archive](../../backend/app/gate/archive.py) are source-controlled. The server associates versioned topic summaries with a source PDF and stores official key metadata independently of [original exercises](../../backend/app/gate/practice.py). Private imports cannot override either collection. [Exam logic](../../backend/app/gate/exam.py) snapshots the selected questions and grading configuration, locks the owner's profile and test and checks the cursor and revision on saves. An expired write cannot alter answers. A single transaction finalizes marks, creates a study entry, advances recall and writes an audit event. Repeated submission returns the stored result.

[Learning analysis](../../backend/app/gate/learning.py) groups finished attempts by subject and topic. It reads current study dates so moving a recall reminder updates planning. The existing API lifespan polls [due attempts and reports](../../backend/app/gate/scheduler.py) every minute. Each owner runs in a separate database transaction. Scheduled reporting is opt-in for the active profile. Reports reuse the existing agent and report table. Google event creation remains behind the [review workflow](../google-setup.md).

See [coverage and grading examples](../phase-7-completion.md), [migration instructions](../setup/local-development.md#phase-7-upgrade) and [privacy boundaries](../security/security-model.md#gate-data).

## Phase 6 Career Intelligence

The [Career dashboard](../../frontend/app/center/career/index.tsx) and [router](../../backend/app/career/api.py) extend the original opportunity tracker. The dashboard and [Assistant](orchestration.md#phase-6-tools) share the same [scoring functions](../../backend/app/career/matching.py). The dashboard ranks the full local set. The Assistant considers a bounded recent subset.

```mermaid
flowchart LR
    Resume[Resume upload] --> Worker[Local parser]
    Worker --> Review[Candidate review]
    Review --> Match[Scoring and ranking]
    Boards[Public boards] --> Fetch[Allowlisted adapters]
    Fetch --> Jobs[(Owner opportunities)]
    Manual[Manual entry] --> Jobs
    Jobs --> Match
    Match --> Career[Career dashboard]
    Match --> Reports[Private reports]
    Mail[Authorized Gmail cache] --> Career
    Library[Saved references] --> Career
    Career --> Draft[Local draft]
    Draft --> Approval[Existing Google review]
```

| Path under `/v1/career` | Contract |
| --- | --- |
| `GET /v1/career` (full path) | Settings, sync state, resume version metadata, ranked jobs, analytics and recent reports. |
| `PUT /settings`, `POST /discover` | Replace preferences or fetch configured boards. A manual check has a five-minute cooldown. |
| `POST /resumes` | Raw bytes and a percent-encoded UTF-8 `X-Filename` header. Returns a private version ID. |
| `GET /resumes/{id}`, `GET /resumes/{id}/file` | Read extracted text, heading lines, structured fields and weak sections or download the original as an attachment. |
| `PUT /resumes/{id}`, `DELETE /resumes/{id}` | Confirm the full corrected candidate profile or delete the version. The last confirmed version supplies match evidence. |
| `GET /jobs/{id}`, `PUT /jobs/{id}` | Read source evidence, matching mail, application kit and history or save a stage and optional tracker fields. Omitted fields survive stage changes. |
| `POST /jobs/{id}/practice` | Evaluate an answer for a question key offered for that job and append the evaluation to history. |
| `POST /reports/{daily,weekly}` | Generate a dated snapshot. Regeneration replaces that period and day. The newest eight reports are retained. |

[Discovery](../../backend/app/career/discovery.py) normalizes provider, board slug and external ID, then checks canonical URLs after removing fragments and selected tracking parameters. Fingerprints distinguish edits from repeat sightings. A complete successful feed can mark a missing role unlisted. An error leaves prior records intact. Application status remains the owner's decision. Passing a deadline affects recommendations without cancelling recorded interviews.

A second poll loop shares the FastAPI lifespan with Google. Every minute it looks for due accounts, installs the transaction-local owner and takes the same PostgreSQL row lock as manual discovery. Concurrent work skips the locked owner. A savepoint isolates each board. Failed boards get up to two scheduled retries after 15 and 30 minutes, bounded by the next daily run. The first scheduled run of a local week produces a rolling seven-day report when enabled. The next-run timestamp survives restarts. Missed days coalesce. A manual refresh that wins the lock after a missed run also produces any due reports. Earlier manual checks and preference-only edits preserve pending work. A retry that runs after the next daily deadline checks all boards. The daily and weekly reports share one ranking snapshot and retain the last known result for each configured board. The in-process worker requires a running API and processes accounts sequentially.

See [verification and scoring](../phase-6-completion.md), [configuration](../setup/local-development.md#phase-6-upgrade) and [privacy](../security/security-model.md#career-data).

## Phase 5 Google integration

The existing API hosts [Google routes](../../backend/app/google/api.py), [authorization](../../backend/app/google/oauth.py), [synchronization](../../backend/app/google/sync.py) and [review execution](../../backend/app/google/reviews.py). The application uses one Google account per NEXUS owner. The API passes only public status, summaries and review details to the dashboard. The web app never exchanges codes or handles bearer tokens.

| Path under `/v1/google` | Contract |
| --- | --- |
| `POST /connect`, `GET /callback` | Start with an empty JSON object. Include a pending review UUID in `review` for the corresponding extra scope. The callback consumes a one-use state and returns through the same-site landing page. |
| `GET /status`, `DELETE /disconnect` | Read connection status or revoke and clear local Google records. Check the returned `revoked` flag. |
| `PUT /preferences`, `POST /sync` | Set interval, briefing_time, timezone, start and end. Sync one bounded page or pass `older=true` for the next older Inbox page. |
| `GET /mail` | Search extracted summaries with `q`, category, offset and limit. Each item includes classification, fields, importance and suggested action. `career=true` returns deduplicated leads. |
| `GET /mail/{id}`, `POST /mail/{id}/draft` | Resolve an owned local ID. Fetch inline text on demand or generate an editable local reply. |
| `GET /calendar?minutes=60`, `GET /briefing` | Return cached primary events, conflicts, available blocks and daily priorities. |
| `POST /reviews`, `POST /reviews/{id}` | Prepare a send or create action. The second request requires the stored fingerprint and an approve or reject decision. Status includes recent reviews. |

The FastAPI lifespan worker checks for due work approximately once per minute. It selects local owner IDs, sets transaction-local owner context, then locks each Google state with `SKIP LOCKED`. Manual sync uses the same lock. The existing scheduled jobs table had no running task queue. This local worker has no Redis dependency. The persisted next run targets the earlier of the next interval and briefing time. Missed polls coalesce on restart. A single process handles owners sequentially, so slow requests can delay briefings.

The first sync reads the profile history position before loading a 20-message Inbox page. Incremental reads resume a Gmail history page, check changed message labels and upsert by owner and Google ID. A stale history cursor or oversized change set restarts a bounded recent sync. Older pages are available on demand. Each sync refreshes 14 days of expanded primary events, up to five pages of 100. A failed sync rolls back new data and cursors together. Availability is withheld after a failed sync or a snapshot more than three hours old.

[Configuration and live verification](../google-setup.md) · [Privacy limits](../security/security-model.md#google-data)

## Phase 4 orchestration

The [orchestrator guide](orchestration.md) covers the architecture diagram, sample conversation, private run history, parallel reads, dependencies, approval boundaries and optional provider. Assistant is part of the signed-in dashboard. The local coordinator handles natural-language instructions alongside the original explicit PDF route.

## Phase 3 command center

The existing authenticated Next.js page now opens [Overview](../../frontend/app/center/overview.tsx). The [dashboard shell](../../frontend/app/dashboard.tsx) keeps the selected module in the URL fragment and the current workspace in memory. An authenticated [FastAPI router](../../backend/app/dashboard.py) returns the workspace on entry, after mutations, when the tab regains visibility and every minute while visible. A failed refresh shows an error and keeps the last snapshot. Global search filters pages and editable records locally. The PDF form stays mounted across module switches so readers can return to the same temporary document.

The snapshot includes the date in the account time zone, preferences, owned tasks and approvals, opportunities, study entries, bookmarks, projects, the last 50 audit events, up to ten recent reports and the shared capability registry. Earlier audit events load in pages of 50. The remaining collections load in full for a personal workspace. Large histories will need pagination and server-side aggregation before a wider rollout.

- The briefing counts unfinished tasks due through today or without a deadline, outstanding study sessions today and pending approvals. The bell uses the saved alert preferences.
- Study totals count completed sessions only. Accuracy divides total correct answers by total attempted questions on completed entries. A scored entry below 60% is flagged for review. Subject progress counts completed topics out of all recorded topics. Recharts plots daily minutes for the last seven calendar days.
- Career skill comparisons use case-insensitive, comma-separated terms. References carry a user-selected type, topic, optional publication date, original link and notes. A bookmark never triggers a download. Project progress is entered by the user.
- The registry indicates available capabilities. The header tracks the current tab’s PDF request from submission to completion or failure. There is no cross-session agent run stream. The Assistant separately polls the run status API. Google is optional. GitHub requires separate authorization and repository selection. Financial feeds require opt-in. The calendar combines dated tasks and study entries.

## Phase 2 foundation

Phase 2 extends the local Research Library. The app still uses a single FastAPI process with a separate PDF worker. The web server checks the session with the API before rendering the dashboard. Every private API operation independently verifies the cookie. The public sign-in screen handles account creation and login. It checks for an active session through the existing same-origin identity request before resuming the workspace. Only the HTTP-only cookie carries the session token. Remembered sessions share a fixed 30-day expiry across rotations, while the shorter option keeps the existing 30-minute window and eight-hour cap. Expired memberships go to the membership screen. The API checks account deadlines separately. No schema migration is needed.

```mermaid
flowchart LR
    UI[Next.js on 3001] -->|Session cookie| API[FastAPI on 8015]
    API --> Identity[Account and session lookup]
    Identity -->|Transaction-local owner| Data[Tasks, profile and approvals]
    Identity --> Search[Research coordinator]
    Data --> DB[(PostgreSQL)]
    Identity --> DB
    Search --> Worker[PDF worker]
```

### Database boundary

SQLAlchemy 2 maps the following tables. [Alembic revision 0001](../../backend/migrations/versions/0001_create_account_and_workspace_tables.py) defines the initial schema and registry seed. [Revision 0002](../../backend/migrations/versions/0002_command_center_records.py) adds workspace records, preferences, task categories and optional deadlines. All application rows have UUIDs and creation and update timestamps.

| Tables | Ownership and behavior |
| --- | --- |
| `users`, `sessions` | Unique normalized email and Argon2id password hash. Sessions reference a user, store a unique token digest and track both deadlines. These tables support identity lookup before owner context exists. |
| `agents` | Shared read-only registry. Revision 0003 enables local tools for six specialists. The owner-specific view enables Email when Google is linked. |
| `user_profiles`, `tasks` | One profile per user. Owner and completion indexes support private task queries. |
| `opportunities`, `study_entries`, `bookmarks`, `projects` | Private planning and reading records. Job URLs are unique per owner. Study entries are indexed by owner and day. |
| `approvals`, `audit_logs` | A request stores its action, owner, task snapshot, status, expiry and decision time. Audit rows record event type, owner if known and optional target ID. |
| `conversations`, `messages` | A composite foreign key requires the message and conversation to have the same owner. The chat API stores both user instructions and assistant replies. |
| `chat_runs` | Revision 0003 stores one owner-scoped trace per instruction, including plan, status, results, usage, request ID and optional approval ID. |
| `research_reports`, `knowledge_documents` | Agent-linked reports and persistent private uploads. Temporary single-file search remains independent. |
| `gate_profiles`, `gate_materials`, `gate_sessions` | [Revision 0006](../../backend/migrations/versions/0006_gate_preparation.py) enforces one active profile and one running test per owner, per-profile material fingerprints and owner-matched references. |
| `career_states`, `resumes`, `career_events` | [Revision 0005](../../backend/migrations/versions/0005_career_intelligence.py) adds three forced-RLS tables. A composite owner and job foreign key ties events to opportunities. The existing opportunities table gains listing metadata, a unique per-owner source key and encrypted tracking. |
| `integrations`, `scheduled_jobs` | Encrypted credential field per owner and provider. Jobs reference agents and have per-owner execution keys. The local Google poller uses its own persisted next-run time. |

Revision [0004](../../backend/migrations/versions/0004_google_intelligence.py) adds owner-scoped Google sync state, mail summaries and single-use review records with forced RLS. Each new table references the existing user with cascading deletion.

For protected records the API filters by the authenticated owner and sets a transaction-local PostgreSQL owner for forced row-level policies. Audit entries are appended in the same transaction as changes. A rejected, expired or changed batch leaves tasks intact. An approved batch deletes only the reviewed tasks under row locks. Individual task deletion remains a direct user command.

See [local configuration, API examples and migration commands](../setup/local-development.md) and the [security model](../security/security-model.md).

## Preserved PDF request path

```mermaid
sequenceDiagram
    participant U as Browser
    participant A as Local FastAPI
    participant C as Coordinator
    participant R as Research worker
    U->>A: PDF bytes and encoded search terms
    A->>A: Validate headers, capacity and size
    A->>C: research.search and typed request
    C->>C: Check allowlist and log run ID
    C->>R: Parse and rank in a child process
    R-->>C: Page excerpts and matched terms
    C-->>A: Validated SearchResult
    A-->>U: Up to five citations or explicit error
```

The Next.js client holds one file in browser memory and posts it directly to the loopback API on each signed-in search. The API has two concurrent search slots per process. AnyIO can terminate a worker when its 20-second search deadline expires. The PDF endpoint exposes only a fixed research operation. Its policy denies unknown capabilities. There is no tool execution based on document text.

**Research contract** · The agent accepts a validated filename, query and PDF bytes. It has one tool, PyMuPDF text extraction. It collapses whitespace and splits each page into 60-word windows with a 15-word overlap. It compares case-folded word tokens, counting each distinct query term once. The earliest highest-scoring window wins per page. Ties between pages preserve PDF order. Pages without matches drop out. An empty list means there was no exact token match in extractable text. The API supplies no probability or external source URL. No automatic retries occur.

## Target architecture

Keep domain modules inside one FastAPI application. Separate workers only for slow, scheduled or isolated operations. Use versioned REST endpoints and Pydantic schemas at boundaries. Centralize grants, provenance and audit records so all seven agents obey the same policy.

```mermaid
flowchart TD
    UI[Next.js dashboard] --> API[FastAPI sessions and request validation]
    API --> C[Coordinator]
    C --> P{Policy and approvals}
    P -->|Allowed| A[Specialist agent]
    P -->|Requires consent| Q[Approval center]
    Q -->|Revalidate| P
    A --> T[Scoped tools and provider adapters]
    T --> S[External services]
    A --> V[Evidence verification]
    V --> C
    C --> D[(PostgreSQL and pgvector)]
    P --> D
    B[Celery Beat] --> R[(Redis)]
    R --> W[Celery worker]
    W --> C
```

1. Authenticate the owner. Classify intent into a registered capability and validate its input. Ask for clarification on ambiguity. Each registry entry declares its ID, description, tools, grants, output schema, timeout, error classes and retry budget.
2. Persist a run with a correlation ID. Send the minimum context required to each specialist. Multiple specialists return independent typed results to the coordinator.
3. Enforce policy on every tool call. Bind consequential actions to a specific approval. Record denial, expiry and completion. Resume only after checking current grants.
4. Validate outputs against stored source records and quotes. Return one answer with evidence and clearly identified gaps. Notify the owner of failures and blockers.
5. Put model and embedding providers behind interfaces. Version embeddings by provider, model and dimensionality. Store page offsets through extraction and OCR. Combine keyword and vector candidates, rerank, and verify supporting excerpts before generation.

## Planned storage

Use SQLAlchemy with reviewed Alembic migrations. Each private record carries an owner foreign key. Enforce tenant ownership on joins, vector queries and background tasks with row-level policies and scoped indexes.

| Domain | Relations and constraints |
| --- | --- |
| Identity | Users, profiles, roles, encrypted integration accounts and grants. Unique provider identity per owner. |
| Career | Resumes, skills, resume skills, companies, jobs, matches, applications and interviews. Unique source and external job ID, plus canonical URL deduplication. |
| Exams | Syllabi by exam, discipline and year, subjects, topics, questions, attempts, mock tests, errors and study sessions. Separate official provenance from generated practice. |
| Finance | Research articles, sources, economic indicators and observations. Keep publication date, event date and reference period distinct. |
| Research | Documents, page chunks, embeddings and citations. Index document hash per owner, chunk position, full text and vectors. |
| Operations | Agents, agent runs, tasks, scheduled jobs, approvals and audit logs. Unique execution key per owner, workflow and scheduled occurrence. Index pending approvals by expiry. |

Set retention per data class before enabling storage. Cascade document erasure to chunks and embeddings. Delete revoked credentials. Limit and redact audit metadata. Test retention jobs, backup expiry and restoration.

## Scheduling and operations

Store instants in UTC. Resolve schedules in the owner's timezone, initially Asia/Kolkata. Default daily times are 07:00 morning briefing, 10:30 career matching, 13:00 technical research, 19:00 career and study review and 21:00 next-day planning. Weekly reports cover jobs Monday, exam performance Wednesday, GitHub Friday and productivity Sunday. All schedules must be editable and respect availability.

Use unique execution keys and transactional state transitions to prevent duplicate work. Retry transient reads with bounded backoff. Reconcile uncertain remote writes before retrying. Monitor latency, queue age, provider failures and permission denials without collecting private content.

## Interface and deployment plan

The command center now includes thirteen views, shared controls and a Recharts study chart. Future provider panels must distinguish locally entered records, verified imports and generated analysis. Preserve the existing disconnected states when authorization expires or a provider is unavailable.

Before any public rollout, replace loopback URLs with authenticated HTTPS routing. Plan managed PostgreSQL with pgvector, private object storage, a secret manager and monitoring. Run migrations once, verify backups, smoke-test health and permissions, and retain a tested rollback release. Use a single scheduling mechanism for each workflow. No cloud resources are provisioned through Phase 11.


## Trial membership and payment boundary

The login page offers a free, isolated seven-day workspace. The [membership contract](../membership.md) covers activation, expiry, trial limits and the separate Razorpay configuration. The API checks the encrypted membership row under the authenticated account before granting workspace access. Scheduled user scans enforce the same deadline. The demo runs without payment credentials and cannot collect a fee.
