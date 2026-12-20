# Phase 12 · Pre-change system audit and plan

Baseline `ae26526` on the Phase 11 branch. The review covered the tracked tree, service boundaries, migrations 0001–0010, tests, dependency manifests, Dockerfiles and Actions workflow. Phases 1–2 have no dedicated completion files in this tree. Their history, README, architecture, initial migrations and tests describe the foundation. The completion reports for Phases 3–11 document the remaining modules and limits. This is an engineering review, not a penetration test or release approval.

| Area | Observation | Priority and action |
| --- | --- | --- |
| Architecture | A protected Next.js dashboard calls FastAPI v1. SQLAlchemy sessions set owner context. PostgreSQL stores records, encrypted integration credentials, original documents and chunk vectors. Local PDF search is transient. | Preserve the modules, session model, forced owner policies and optional pgvector path. |
| Deployment | Local Compose maps loopback ports. The frontend, Google and GitHub callbacks and trusted hosts assume loopback. Signup is public. The API currently migrates at startup in local Compose. | Block release until a single HTTPS origin, restricted enrollment, isolated databases, CA verification and separate migration step exist. |
| Dependencies | Python 3.13, Node 24, PostgreSQL 17, optional pgvector, Tesseract and optional local ONNX. PostgreSQL leases and API lifespan polling already support background work. | Keep one supervised API with embedded workers on a small host. Require persistent encrypted managed database storage and backups. Keep credentials off the web tier. |
| Sessions and actions | Argon2, hashed opaque sessions, idle and absolute expiry, origin guard, write header, OAuth state and PKCE, fixed Google write endpoints, GitHub signature validation and explicit decisions exist. | Require secure cookies and exact hosted callbacks. Retain authorization outside model output. Disallow open hosted enrollment. Prevent forwarded header spoofing at the private proxy boundary. |
| Agents | Career, GATE, RBI, Research including Knowledge, Developer, Email and Productivity use registered tools. Optional classification sees a user instruction and returns typed hints. Workflow dispatch is a separate entry point. | Apply account denials to both dispatch paths, preserve integration scopes and review requirements, bound optional routing and expose recorded usage. |
| Documents and content | Upload caps and parsing limits exist. Retrieval filters by owner and version. React renders external text. GitHub snapshots, publisher data, documents and mail are untrusted. | Add a storage budget, browser restrictions and recovery testing. Keep outbound provider selection operator-controlled. Native parsers need isolation before broader exposure. |
| Reliability | Liveness alone misses lost database access, schema drift, stopped schedulers and provider failures. A failed polling task can disappear unnoticed. | Add readiness, worker progress checks, redacted request timing, thresholds and alerts. Exercise a scheduled job and a real restore in disposable storage. |
| Performance | Full dashboard lists and filtered passage scans grow with library size. Polling visits users sequentially. Workers share a connection pool. | Bound pool waits, query duration, concurrency and storage. Measure representative workloads before changing retrieval semantics. |
| Release gaps | Existing CI runs tests and Compose smoke checks. No hosted manifest, privileged release gates, recovery drill, dependency audit or production evidence exists in the branch. | Add manual protected staging and production workflows, security checks, restore and rollback procedures. Keep deployment disabled pending explicit approval and operator configuration. |

## Implementation sequence

1. Separate environment configuration and harden HTTP, sessions and provider boundaries. Add operational checks, quota enforcement and permission controls.
2. Connect state to Overview and Settings. Preserve local operation and exercise existing routes.
3. Prepare the hosted stack, manual release gates, security checks, alerting and recovery tooling.
4. Validate with synthetic data, repeat the existing suites, verify browser screenshots and write the final checklist. Do not publish, merge or deploy in this phase without separate authorization.
