# System design

[Overview](../../README.md) · [Security model](../security/security-model.md) · [Delivery plan](../roadmap/implementation-roadmap.md)

## Phase 2 foundation

Phase 2 extends the local Research Library. The app still uses a single FastAPI process with a separate PDF worker. The web server checks the session with the API before rendering the dashboard. Every private API operation independently verifies the cookie. The public sign-in screen handles account creation and login.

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

SQLAlchemy 2 maps the following tables. [Alembic revision 0001](../../backend/migrations/versions/0001_create_account_and_workspace_tables.py) defines the schema and registry seed. All application rows have UUIDs and creation and update timestamps.

| Tables | Ownership and behavior |
| --- | --- |
| `users`, `sessions` | Unique normalized email and Argon2id password hash. Sessions reference a user, store a unique token digest and track both deadlines. These tables support identity lookup before owner context exists. |
| `agents` | Shared read-only registry. Only research is enabled. |
| `user_profiles`, `tasks` | One profile per user. Owner and completion indexes support private task queries. |
| `approvals`, `audit_logs` | A request stores its action, owner, task snapshot, status, expiry and decision time. Audit rows record event type, owner if known and optional target ID. |
| `conversations`, `messages` | A composite foreign key requires the message and conversation to have the same owner. No chat endpoint yet. |
| `research_reports`, `knowledge_documents` | Agent-linked reports and per-owner document hashes are schema foundations. Local search does not populate these tables. |
| `integrations`, `scheduled_jobs` | Encrypted credential field per owner and provider. Jobs reference agents and have per-owner execution keys. No external providers or scheduler are running. |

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

The Next.js client holds one file in browser memory and posts it directly to the loopback API on each signed-in search. The API has two concurrent search slots per process. AnyIO can terminate a worker when its 20-second search deadline expires. The coordinator exposes only a fixed research operation. Its policy denies unknown capabilities. There is no tool execution based on document text.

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

Expand the local Research Library into an overview, seven specialist views, knowledge base, calendar, task manager, approval center, audit logs and settings. The overview should summarize priorities, openings, applications, exam progress, current affairs, research, GitHub activity and pending approvals from actual records. Add shadcn/ui controls and Recharts when interactive reporting requires them.

Before any public rollout, replace loopback URLs with authenticated HTTPS routing. Provision managed PostgreSQL with pgvector, Redis, private object storage, a secret manager and monitoring. Deploy Next.js to Vercel and the API, workers and a single Beat scheduler to Render or AWS. Run migrations once, verify backups, smoke-test health and permissions, and retain a tested rollback release. No cloud resources are provisioned in Phase 1.
