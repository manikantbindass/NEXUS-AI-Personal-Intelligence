# Phase 5 · Gmail and Google Calendar

**Local implementation verified with simulated Google responses. Live account verification remains open.** This branch extends Phase 4 without a production deployment. No authorized Google web client was configured during testing. No real mailbox was read, no message was sent and no calendar event was created.

## What changed

- **Gmail** — Read Inbox pages, refresh by history cursor, fall back to a recent page after expiry, and inspect plain text or sanitized HTML. The classifier recognizes jobs, interviews, recruiters, academics, GATE, RBI and banking, finance, deadlines, general mail, promotions and suspicious messages. It separates source excerpts from suggested actions and replies. The Career view groups matching company and role pairs without creating permanent copies in the saved jobs table.
- **Calendar** — Read expanded primary calendar events over a 14-day window. Day and week views include start and end times, location and conflict indicators. Find free blocks in configurable hours, starting with Asia/Kolkata. New events require a final live availability check. No event edit or deletion endpoint exists.
- **Assistant** — Six new or activated read tools connect Email, Career and Productivity. Interview planning uses the previous tool's evidence before suggesting preparation blocks. A proposed event opens an editable form. Email and calendar content never grants permission to execute a tool.
- **Approvals** — A local reply or event becomes a frozen ten-minute review. The owner approves the precise recipient, subject and body or the title, start, end, time zone, description and location. Stored payload, account, permission, active session and expiry are rechecked. Every write requires its own decision.
- **Dashboard** — Settings handles consent, disconnect and monitoring. Inbox supports search, filtering, details, status and drafts. Overview, alerts, Calendar, Career, Assistant and Approvals use owner-specific results. The morning snapshot includes study openings, schedule, deadlines, interviews, conflicts and a suggested priority.
- **Authorization** — The server uses offline authorization, state, PKCE, a temporary browser proof, encrypted tokens, expiry-aware refresh and attempted revocation. Initial grants are `gmail.readonly` and `calendar.events.owned.readonly`. A pending action can request `gmail.send` or `calendar.events.owned`. The [setup guide](google-setup.md) lists full scope URLs and instructions for Google Cloud.
- **Data** — [Revision 0004](../backend/migrations/versions/0004_google_intelligence.py) adds `google_states`, `google_mail` and `google_reviews`, with indexes, ownership, foreign keys and forced row-level policies. Existing integration encryption, sessions, task approvals, chat history and audit infrastructure remain in use. [Security details and retention](security/security-model.md#google-data).

## Project map

```text
backend/app/google/                  OAuth, API client, MIME parsing, calendar, sync, briefings and reviews
backend/app/orchestration/            Registry, permissions, private traces and Google tool handlers
backend/migrations/versions/0004_*   Additive PostgreSQL migration
backend/tests/test_google.py         Offline HTTP transport and isolated database tests
frontend/app/center/                 Inbox, Google settings, briefings, review and event controls
frontend/app/google-return/          Same-site navigation after OAuth
frontend/tests/google.spec.ts        Setup, denied return, safe rendering and responsive controls
docs/google-setup.md                 Local setup and live verification checklist
```

## Checks run locally

| Check | Result |
| --- | --- |
| Alembic upgrade and schema check | Revision 0004 applied. No drift. Automated upgrade, downgrade to base and re-upgrade used an isolated schema. |
| Ruff lint and format check, mypy | Passed. 37 Python source files checked by mypy. |
| Pytest with PostgreSQL | 67 passed, including 13 Google cases. One Starlette deprecation warning about the HTTPX test client. |
| ESLint and TypeScript | Passed. |
| Next.js production build | Passed, including the OAuth return page. |
| Playwright with local Chrome | 8 desktop and 8 phone tests passed. The Google test uses a real signed-in isolated workspace for setup and simulated Google dashboard data for connected controls. |
| Docker Compose configuration | Passed. The complete container stack and hosted CI were not run for Phase 5. |
| Real Google account | Pending OAuth setup and an authorized test account. |

[Desktop screenshot](google-setup-desktop.png) · [Phone screenshot](google-setup-phone.png). Both show the actual disconnected setup screen.

## Limits and next verification

1. Follow [local setup and migration](setup/local-development.md#phase-5-upgrade), then [configure the test client and run the live checklist](google-setup.md#live-verification-checklist). Granting access to another application does not configure NEXUS.
2. Summaries use short extracts, rules and reply templates. Thread-level sent evidence can miss replies sent in a separate conversation. Classifications, date mentions and deduplication are approximate. The assistant lists up to ten matching emails. Search covers cached summaries, with up to 250 recent messages from 30 days. Attachment contents are excluded.
3. Availability uses the primary calendar and saved hours. Local date-only tasks, other calendars and concurrent Google edits can affect actual availability. Suggested blocks are advisory. The calendar cache caps requests at 500 events and withholds suggestions after failure or staleness.
4. The in-process poller requires a running API. Briefings and alerts are in-app. There is no hosted worker, push notification service or exactly-once delivery guarantee. Verify uncertain writes directly in Google before any further action.
5. Live OAuth, API permissions, token renewal, external sends, insertions and remote revocation have only been exercised with simulated responses. Phase 6, deployment and publication require separate approval.
