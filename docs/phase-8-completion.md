# Phase 8 · RBI, banking and financial intelligence

17 December 2026 · Local feature branch `codex/phase-8-rbi-intelligence` · Built on Phase 7 commit `b6b14a5`

**Status** — Implemented locally with partial live source coverage. The dashboard is usable offline with reviewed material and private imports. Automated RBI access remains unavailable in this environment.

## 1. Workspace

The RBI page now has an overview, monitor, policy, banking, economy, international, fintech, Grade B, library, briefing and source views. Existing references are still editable. Assistant answers cite saved evidence and can propose exercises. The owner starts practice. Users can combine finance with explicit GATE or Research requests through the existing coordinator.

## 2. Live source checks

The final parser retrieved 96 dated RSS entries from five publisher endpoints. SEBI returned 30, BIS 6, Federal Reserve 15, ECB 15 and Bank of England 30. This was a read-only parser check with no automatic account imports. See [publisher links, coverage and methodology](financial-sources.md).

## 3. Coverage gaps

All three RBI checks stopped at HTTP 418 for robots. PIB returned a redirect at that step. The Bank of Japan and three World Bank indicator calls timed out. No access rules were bypassed. The directory provides manual research links for other publishers, banks and secondary commentary. IMF and World Bank publications in the reviewed collection were checked manually.

## 4. RBI monitor and research library

Publication dates, reference periods, events, effective dates and compliance deadlines are distinct fields. RSS extraction depends on available metadata and explicit language. Dated manual entries can add issuer, department, provisions, scope, identifier, section, revision, rationale, tags and indicators. A new version preserves the prior one. Search and filters include older revisions on request. User-entered classifications stay unverified.

## 5. Monetary policy

The archive compares two dated MPC decisions with repo, SDF, MSF, Bank rate, stated rationale, stance and fiscal-year projections. It also includes a historical CRR schedule and an SLR reference. Read the linked directions for scope. The system accepts explicitly dated rates and charts percentage-point changes. It has no continuous RBI history or live liquidity, securities or open-market operations feed.

## 6. Economy and international research

Validated observations cover growth, inflation, employment, activity, trade, flows, reserves, banking, rates and fiscal measures. Actual reviewed observations cover a subset, including consumer prices, asset quality, fiscal growth and IMF calendar-year forecasts. The [indicator definitions](../backend/app/rbi/contracts.py) describe what can be recorded. Many series need manual data. The workspace keeps fiscal and calendar dates, frequencies and projections separate.

## 7. Banking and fintech

Classification and search cover regulation, bank credit, deposits, fraud, inclusion and digital payments. Reviewed examples include Jan Dhan, bank asset quality, MSME financing and digital rupee versus UPI. The Gmail panel reads at most ten cached banking subjects and senders from the last 30 days. These private leads never become evidence automatically. No external mail, trades or financial account changes are initiated.

## 8. Grade B

The [official General 2026 notice](https://www.rbi.org.in/hindi1/Upload/content/PDFs/DEPR29042026_HA2.pdf) supports the Phase II study outline. Other years show general study mode. Daily reading, notes, revision scheduling, accuracy and answer history reuse workspace features. Generated MCQs and multiple-select questions require publisher or reviewed material. The server rejects shortages and duplicate answers. Writing, essay, précis, case and interview prompts include review guidance. Seven text checks suggest improvements. They cannot verify the truth of an answer or award an official grade.

## 9. Reports and alerts

Monitoring and scheduled reports start off. Reports use the profile timezone, default Asia/Kolkata. Daily covers the local publication day, weekly covers seven days ending Sunday and monthly covers the month through its last day. Manual reports can end on earlier dates. They rank up to 15 saved records, include links and dates, identify numerical disagreements and separate commentary. An empty window saves nothing. Repeating an unchanged selection creates no duplicate.

The bell counts current records in selected topics. Deadlines, effective dates and upcoming events use the chosen lead time. Recent revisions, high-priority keywords or observations published in the last seven days, and other items published today also qualify. Alerts stay local. A scheduled report runs once at or after the chosen time while the API is available. Check again manually for later releases.

## 10. Implementation and storage

| Path | Responsibility |
| --- | --- |
| [backend/app/rbi](../backend/app/rbi) | Source registry, extraction, archive, validation, evidence, summaries, practice, API and scheduler |
| [Migration 0007](../backend/migrations/versions/0007_financial_intelligence.py) | Owner-scoped finance states, immutable release versions and exercises |
| [Orchestration](../backend/app/orchestration) | Read permissions, routing, citations and exercise proposals |
| [frontend/app/center/rbi](../frontend/app/center/rbi) | Workspace, charts, reports, practice and source controls |
| [API tests](../backend/tests/test_rbi.py) and [browser test](../frontend/tests/rbi.spec.ts) | Offline publisher fixtures, API and workflow regression checks |

The migration increases the number of tables with forced row-level security from 24 to 27. Preferences, document content and exercise payloads use the existing encryption key. Shared research reports, study entries and operational metadata have separate retention and visibility. See [security boundaries](security/security-model.md) and [API contracts](architecture/system-design.md#phase-8-financial-intelligence).

## 11. Local verification

| Check | Result |
| --- | --- |
| Ruff lint and format check | Passed, 75 files checked |
| mypy app tests | Passed, 67 source files |
| Alembic current and check | 0007 at head, no schema drift |
| pytest | 120 passed, including 103 prior tests, migration round trip and forced owner policies. One Starlette TestClient deprecation warning about httpx. |
| ESLint, TypeScript and production Next.js build | Passed |
| Docker Compose configuration and local documentation links | Configuration validated and all 236 local references resolved |
| Chrome Playwright | 22 passed in the final run, 11 desktop and 11 phone. The RBI flow covers loading, chart values, a descriptive answer, feedback, saved briefing and citation. |

The first browser attempt exposed an ambiguous assertion and a request quota shared across tests. Browser cases now run in separate groups with fresh API processes. Production limits are unchanged. Simulated Gmail checks cover private leads. Simulated scheduler tests cover first check, duplicate suppression and a Sunday at month-end. No live Google account, unattended multi-day run or GitHub Actions run was used for Phase 8.

## 12. Limitations

This is a local research and education tool. Keyword classification, excerpt extraction, numerical checks and study templates can miss important context. There is no universal full-text crawler, paywall access, automatic legal assessment, investment recommendation or complete exam course. Verify amendments and eligibility directly. The scheduler requires a running process and the current ledger is sized for personal collections. No deployment or Phase 9 work was performed.

## 13. Screenshots

[Desktop](rbi-desktop.png) · [Phone](rbi-phone.png) · Captured in isolated test accounts using the reviewed publication collection.

![RBI Intelligence dashboard](rbi-desktop.png)

## 14. Setup

Keep the existing database and root `.env`, including `INTEGRATION_KEY`. Back up the database first. Follow the [Phase 8 upgrade](setup/local-development.md#phase-8-upgrade) and [quick start](../README.md#quick-start). No additional key or paid service is needed. After signing in, choose **RBI Intelligence → Load reviewed publications** or add a publication in **Library**. In **Sources**, select an exam year and opt into any desired checks or reports. Existing Google authorization is optional.
