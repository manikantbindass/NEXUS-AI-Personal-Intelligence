# Phase 3 delivery report

The signed-in page now opens a responsive command center. The existing local PDF worker, session cookie, account APIs, task and approval operations remain in use. No model key or third-party account is required.

## What is connected

| Area | Data and behavior |
| --- | --- |
| Overview, Tasks and Calendar | The dashboard reads the private account snapshot. Tasks support categories and deadlines. The day and week views include local study entries. The briefing and bell count records using the profile time zone. |
| GATE Preparation | PostgreSQL stores planned and completed topics, study sessions, revisions and mocks. The seven-day chart and accuracy figures are calculated from completed records. |
| Career Intelligence and Developer Intelligence | Owners record jobs, application stages, interview notes, portfolio progress, technologies and links. Skills use exact keyword overlap. Coding tasks are the Development subset of Tasks. |
| RBI Intelligence and Research Library | The same saved references can appear in both views. The policy view filters by subject. The local PDF search still returns page citations. The excerpt preference changes how many of those results are displayed. |
| Approvals and Audit Logs | Owners review a snapshot of completed tasks, reject it or explicitly approve deletion. The API rechecks ownership, expiry and changes. History and account events come from PostgreSQL. |
| Settings | Account details, password changes and session renewal use the original APIs. Theme, daily study target, skills, notification preferences and PDF result limit persist per user. |
| Inbox | Disconnected interface only. It has category, search and read-state controls without a connected mailbox. |

The [README](../README.md#inside-the-command-center) describes all twelve pages. Screenshots show an isolated browser test account with example tasks and study sessions.

[Desktop dashboard](command-center.png) · [Phone dashboard](mobile.png) · [Tablet calendar](calendar.png) · [GATE](study.png) · [Research Library](research-library.png) · [Sign-in](sign-in.png)

## Changed project structure

```text
backend/
  app/dashboard.py                    Snapshot, validation, preferences, private record operations
  app/{models,schemas,workspace}.py   Data model and task extensions
  migrations/versions/0002_command_center_records.py
  tests/{test_dashboard,test_workspace}.py
frontend/
  app/dashboard.tsx                   Navigation, search, activity, refresh and session controls
  app/center/
    account.tsx, workspace.tsx         Settings, calendar, inbox and audit history
    data.tsx, ui.tsx, editor.tsx       Shared contracts, controls and forms
    overview.tsx, landscape.tsx        Briefing, chart and original mountain illustration
    records.tsx                       Career, GATE, references and projects
  app/center.css                      Responsive layouts, themes and focus states
  app/tasks.tsx, app/research.tsx      Tasks, approvals and PDF search
  tests/                              Playwright flows
docs/
  architecture/, roadmap/, security/, setup/
```

## Verification

The final Playwright suite passed twice, 12 of 12 cases per run, with and without additional screenshot fixtures. It exercised the production build in Chrome at 1440 × 900 and 375 × 812. The desktop navigation test also visited all twelve modules at 820 × 1080 and checked for horizontal overflow. Coverage includes session renewal, login after logout, approvals, task deletion, study validation, saved preferences, project creation and deletion, PDF activity, loading, errors and retry.

Local checks used PostgreSQL 19 and Chrome. Ruff lint and formatting, mypy, Alembic schema comparison, ESLint, TypeScript, the production Next.js build and Compose configuration validation passed. All 34 backend tests passed. The Starlette test client emitted a deprecation warning about its current httpx adapter. Docker service startup and remote CI were outside this local verification.

One earlier desktop sign-in encountered a transient profile failure. Its cause remains unconfirmed. The Next.js session check now retries a failed transport or HTTP 502, 503 or 504 once within its original eight-second budget. A separate local test server verified recovery after one 503, the unavailable screen after two 503 responses, the sign-in redirect on 401 and the rate-limit message on 429. Neither 401 nor 429 was retried.

Use the [verification commands](../README.md#verification) with PostgreSQL running. The backend tests create isolated schemas. The upgrade test inserts a Phase 2 profile and completed task, migrates them through revision 0002 and checks their values and defaults. Browser checks use the production Next.js build with FastAPI and a separate database schema.

## Operating limits

- All job, project, study and reference records are entered by the owner. There is no resume scoring, question generation, source verification or automatic reporting. An empty report area is expected.
- Gmail, Google Calendar synchronization and proposals, Drive, GitHub activity, publication and job feeds are unavailable. The activity indicator tracks local PDF requests in the current tab. The bell is local to the app.
- Existing data is loaded as a personal workspace snapshot. Large histories will require more server-side pagination. Audit events already support pagination. PDF bytes remain temporary.
- Local testing covers Chrome at selected widths. Cross-browser compatibility, full accessibility conformance, hosted security and production capacity remain unverified. Phase 4 and deployment are outside this delivery.

## Run or upgrade

Preserve the existing database and root `.env`. For a new installation, generate the file once with `python scripts/init_env.py`. From the project root, `docker compose up --build` starts the services and migrates the Compose database. Open [the local command center](http://127.0.0.1:3001). For an existing native PostgreSQL installation, use the [migration guide](setup/local-development.md#apply-migrations) and [native startup commands](../README.md#native-development). Keep the host and database credentials consistent with Phase 2.
