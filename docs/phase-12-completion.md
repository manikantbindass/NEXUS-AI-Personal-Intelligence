# Phase 12 verification and release decision

**BLOCKED for release.** Local implementation and testing are complete on `codex/phase-12-production-readiness` above Phase 11 revision `ae26526`. No push, pull request, merge, hosted workflow dispatch or deployment was performed for this phase. The evidence below distinguishes the development environment from a hosted service.

**PASS** means the named check ran successfully in its stated scope. **FAIL** means an attempted check did not meet its requirement. **BLOCKED** means approval or infrastructure is missing. **NOT TESTED** means no verification was performed for that claim.

## 1. System architecture — PASS locally

The [pre-change review](phase-12-audit.md) and [system design](architecture/system-design.md) cover the existing Next.js dashboard, FastAPI v1, SQLAlchemy, PostgreSQL, specialist tools, approvals, event processing and scheduled work. The existing ten migrations remain intact. New pieces are grouped as follows.

```text
backend/app/             access, status, operations, enroll, privileges and existing modules
backend/tests/           test_release.py and recovery_drill.py
frontend/app/center/     system.tsx, system.css and dashboard integration
frontend/                proxy.ts, app/error.tsx, app/icon.svg, tests/hosted-smoke.mjs
infra/                   Caddyfile, runtime.env.example, transfer, release, backup and watch scripts
compose.hosted.yaml      separate hosted services and maintenance profile
.github/workflows/       checks.yml and release.yml
scripts/recovery.ps1     disposable PostgreSQL drill
docs/                    audit, operations, verification, guides and screenshots
```

## 2. Security review — PASS for the checks below

- **PASS** · Local tests cover authentication, session expiration, revocation, invalid requests, ownership, denial, approval replay, file validation, untrusted text and selected provider failures. See [security review and residual risks](security/security-model.md).
- **PASS** · npm audit reported zero findings. pip-audit checked 64 installed pinned distributions including optional embedding dependencies, zero skipped and no known vulnerabilities reported. Gitleaks v8.24.3 found no leaks across 42 local commits through the implementation and runbook. These are point-in-time, rule-based checks.
- **PASS** · Hosted-mode loopback smoke checked distinct CSP policies, sign-in hydration, navigation to login, no registration control, browser errors and absence of test values for five server variables and private API addresses in static JavaScript.
- **NOT TESTED** · Independent penetration testing, comprehensive secret absence, container OS vulnerability assessment, hosted TLS and external authorization. No provider credentials were required for these tests.

## 3. Findings addressed — PASS locally

Hosted configuration rejects loopback defaults, a wrong stage database, insecure cookies, mismatched callbacks and a disabled scheduler. Hosted self-registration is closed. API failures conceal internal exception details. Runtime privileges, budgets and owner preferences narrow access. A storage check accounts for replacement bytes under a lock. A worker stall can now fail readiness. The dashboard uses aggregate queries for the new counters.

**FAIL on initial runs, PASS after correction** · A session-renewal timing problem after profile changes was corrected. The hosted smoke initially required a 307, but the streamed page can navigate after a 200. The test now verifies browser navigation and an enabled sign-in form. A missing icon was added. A setup label mentioned a secret variable name, so the bundle test now looks for injected test values. These were local development findings.

## 4. Infrastructure — PASS design review, BLOCKED provisioning

Proposed per environment: a dedicated Linux host, Caddy, Next.js, one FastAPI process with seven polling loops and a private managed PostgreSQL 17 instance with pgvector. PostgreSQL also stores documents, vectors and durable scheduling state. No new queue service or bucket. Single-host downtime, database growth and external backup costs remain material. No provider or plan was purchased.

## 5. Deployment configuration — PASS static checks

Local and hosted Compose configuration checks, Caddy validation, Bash syntax checks and actionlint 1.7.7 passed. The hosted frontend compiled using the same-origin API flag and private SSR address. **NOT TESTED** · A complete hosted image build, SSH transfer, live DNS, automatic certificates and remote preflight. The hosted service has no verified public endpoint.

## 6. Database and storage — PASS locally

PostgreSQL 17 with pgvector was initialized in an isolated local Compose project. Alembic reached 0010, drift check passed, and tests exercised upgrade, downgrade and re-upgrade on an isolated schema. On the restored database the grants routine ran twice. A separate non-owner runtime role passed local registration, login, logout, dashboard, readiness and seven worker heartbeats. Checks confirmed it lacked schema creation, user deletion, agent updates, audit deletion and schema-version updates. The local database owner performed grants in this drill. **BLOCKED** · Actual managed database identities, certificate verification and storage encryption.

## 7. Recovery — PASS local logical restore

A real custom-format pg_dump was restored with pg_restore into a fresh database. The drill compared the original PDF checksum after decryption, chunk count, pgvector result, document citation and workflow checkpoint. An unscoped session could not read the stored document. **NOT TESTED** · Off-host age encryption and restore, point-in-time recovery, retention timers, key escrow, account erasure and rollback of a deployed release. See [recovery instructions](operations.md#5-backups-restoration-and-rollback).

## 8. CI and release automation — PASS locally, BLOCKED on GitHub

The prepared workflows add audits, history scanning, validation and hosted browser checks. Release requires manual dispatch, protected main, a successful push check for that SHA, staging and a separate promotion path with required independent review. Only the post-production tag job requests repository write access. **BLOCKED** · GitHub environment protection, branch settings, Actions results for this branch, production review and tagging are unverified. Earlier phases' results cannot establish Phase 12 status.

## 9. Monitoring — PASS for local probes

Local checks exercised the readiness success and unavailable paths, worker alerts, error sanitization and the private metrics guard. Recorded request timing and recent failures feed process-local counters. Overview shows worker status, scheduled work, connected services, latest report, notifications, approvals, projects and library activity. Settings manages specialist access and model opt-in with recorded usage. **NOT TESTED** · Actual alert routing, storage alarms, provider uptime and long-running polling. Provider signals count selected operations. Token totals can omit encrypted traces and missing usage. No billing totals were verified.

## 10. Performance — PASS for the bounded exercise

Four concurrent FastAPI test clients used a synthetic account on local PostgreSQL. Requests ran in batches against warm data. Times exclude external network and TLS. Throughput includes client setup. The final sample used one generated PDF and five text files with the default local encoder.

| Exercise | Sample | Median ms | p95 ms | Requests/s |
| --- | ---: | ---: | ---: | ---: |
| Dashboard | 40 | 309.00 | 505.96 | 8.39 |
| Repeated pgvector query | 20 | 274.89 | 336.31 | 8.46 |

All 60 reads met the assertions. Six documents took 11.17 seconds to upload and index, with 42 chunks and 22 new embeddings. The earlier concurrent development run recorded 492.82 ms and 434.80 ms p95 respectively and 16.02 seconds for ingestion. Different machine workloads preclude attributing changes to the query optimization alone. One hosted-mode login navigation entry measured 191 ms on loopback. **NOT TESTED** · Internet performance, sustained load, production memory headroom, cold queries at scale, large libraries or multi-host operation.

## 11. System integration — PASS within local scope

Ruff lint and formatting passed across the backend, with 108 files formatted. mypy passed on 97 source files. **164 pytest tests passed** in 148.35 seconds, with one Starlette TestClient httpx deprecation warning. The optional local model and English OCR data were available. The new operator grants routine was verified separately against the restored database. ESLint, TypeScript, standard production build and hosted production build passed. **28 Playwright tests passed** in four groups of 4, 10, 4 and 10 on desktop and phone with installed Chrome. The hosted login smoke ran separately. [Run the checks](../README.md#verification).

| Module | Status | Evidence and limits |
| --- | --- | --- |
| A · Account | PASS | Real local sessions, invalid credentials, renewal, logout, profile, isolation and tasks. Interactive hosted enrollment remains untested. |
| B · Orchestration | PASS | Local dispatch, bounded retries, permission denials and opt-in quota. Provider responses simulated. |
| C · Career | PASS | Private resume versions, matching, tracking, interview preparation and fixture boards. |
| D · GATE | PASS | Exam profiles, autosave, interrupted attempt, grading, review and scheduled work. |
| E · RBI | PASS | Stored sources, provenance checks, dated comparisons, study reports and routing over a synthetic upload. Live source coverage unverified. |
| F · Knowledge | PASS | Real PDF search, OCR, optional ONNX, pgvector comparison, indexing, citations, replacement, deletion and cross-account denial. |
| G · GitHub | PASS | Offline consent, snapshots, handoffs, permission and ownership tests with simulated provider data. |
| H · Gmail | PASS | Simulated synchronization, rendering, scope, denial, expiry and exact approval. No message sent. |
| I · Calendar | PASS | Simulated events, timezone conflicts, consent and one-use review. No event created. |
| J · Workflows | PASS | A real local daily schedule reached its wall-clock occurrence in Asia/Kolkata. It completed one productivity summary, recorded one notification and advanced the next due time. Tests also exercised failed steps, lease loss and retry. |
| K · Approvals | PASS | Pending decisions, rejection, expiry, replay, blocked writes and owner isolation. |
| L · Notifications | PASS | Local workflow notices, report inbox, event deduplication and UI checks. |
| M · Workers | PASS | Seven fresh local polling heartbeats, real index work, scheduled execution and recovery tests. |

**NOT TESTED** · Live GitHub, Gmail, Calendar, remote model or end-to-end real employer and publisher workflows in this phase. The synthetic PDF-to-workflow test verified source retention. It did not certify the quality of a real GATE revision guide or current RBI briefing.

## 12. Production deployment — BLOCKED

Neither staging nor production was deployed. The branch remains local and main is unchanged.

## 13. Production URL — BLOCKED

There is no live URL to report.

## 14. Required environment — PASS templates, BLOCKED real values

See the [variable reference](operations.md#3-configuration-reference), [runtime template](../infra/runtime.env.example) and [local defaults](../.env.example). Hosted operation needs distinct runtime and migration identities, CA bundle, database and encryption secrets, a domain, release settings and optional provider configuration. Actual values belong in operator-controlled storage.

## 15. Manual setup — BLOCKED

Obtain approval before provisioning or releasing. Follow [operations](operations.md) for isolated hosts and databases, DNS, restricted SSH, database roles, secret files, off-site backup identity, external alert destination, protected GitHub environments and test accounts. Test staging before requesting production authorization. Keep credentials out of chat.

## 16. Known limitations — NOT TESTED beyond local scale

No high availability, distributed rate limiting, general-purpose agent execution, automatic model billing reconciliation, public identity recovery or comprehensive retention automation. Specialist settings govern Assistant and workflow tools. They do not disconnect integrations or disable every standalone feature. The overview is a snapshot. Native parser isolation, accessibility and performance need independent hosted evaluation.

## 17. Outstanding risks — BLOCKED for release

Protect the encryption key and database backups together through separate custody. Rehearse credential rotation and account deletion. Verify restricted egress, input parser containment, least-privilege provider consent, actual reviewer enforcement and alerts. Review the risk of rebuilding mutable base images on each host. Review the [security model](security/security-model.md) before allowing external users.

## 18. Screenshots — PASS locally

[Desktop Overview](system-desktop.png) · [Phone Overview](system-phone.png). Both show synthetic empty accounts. The seven-worker indicator is a local observation.

## 19. Final release checklist — BLOCKED

| Gate | Local evidence | Hosted acceptance |
| --- | --- | --- |
| Environment and secrets | PASS validation and templates | BLOCKED private configuration |
| Migration and runtime privileges | PASS local database | BLOCKED managed instance |
| Automated backups and rollback | PASS local dump, restore and written instructions | NOT TESTED scheduled archive and rollback |
| HTTPS, DNS and browser policy | PASS browser policy on loopback | BLOCKED domain and certificates |
| Authentication and two-user isolation | PASS | NOT TESTED |
| Optional integrations and access revocation | PASS offline tests | BLOCKED test grants |
| Workers, scheduler and readiness | PASS | NOT TESTED |
| Notifications and approvals | PASS in-app | NOT TESTED |
| Document persistence, search and citations | PASS including restored copy | NOT TESTED |
| GitHub connection and signed deliveries | PASS simulated | BLOCKED test app |
| Frontend production builds and backend startup | PASS native | NOT TESTED hosted stack |
| Monitoring and rollback instructions | PASS probes and documentation | NOT TESTED alerts and recovery times |
| Actions, review, staging, production and tag | PASS syntax only | BLOCKED owner approval and environment controls |

No unresolved local suite failures were observed. Hosted gates remain open.

## 20. Recommended improvements — NOT TESTED

Prioritize a staging rehearsal with verified restore and rollback, single-build promotion by image digest, restricted parser workers, monitored persistent usage counters, automated deletion and key rotation, then sustained load and accessibility testing. Reassess readiness from those results before admitting real data.
