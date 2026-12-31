# Local development and migrations

[README](../../README.md) · [Architecture](../architecture/system-design.md) · [Security](../security/security-model.md)

## Exam practice upgrade

Back up PostgreSQL and the existing integration encryption key together. Stop services before migrating. From the activated backend directory run `alembic upgrade head`, `alembic current` and `alembic check`. Verify revision `0013`, rebuild the frontend and restart both services together. The readiness probe checks this version. No new service, secret or model is required.

Existing study records have empty paper and time fields. Reverting to 0012 drops both columns, including scheduled test content and submitted answers. Restore a matching backup and application version for recovery.

## Phase 12 upgrade

Keep your existing local database, encryption key and environment file. Back up before upgrading. Follow the [Phase 11 steps](#phase-11-upgrade) for older installations. Phase 12 originally used 0010. Upgrade through the current head above. Run `alembic upgrade head` and `alembic check` from the activated backend, then rebuild the frontend and restart both services. For Compose, use `docker compose up --build`. The new limits default to the values in [.env.example](../../.env.example). Leave hosted settings unset on loopback.

Check `http://127.0.0.1:8015/health` and `http://127.0.0.1:8015/ready`. Sign in at `http://127.0.0.1:3001` and check Overview. After a hosted frontend smoke test, unset `NEXT_PUBLIC_NEXUS_HOSTED` and rebuild before using local registration. See [operations](../operations.md) for separate hosted instructions.

## Choose one database

From the root, run `python scripts/init_env.py` once. This uses only the Python standard library and fills the blank values in [.env.example](../../.env.example). The generated root `.env` stays outside Git and both Docker build contexts. Keep its contents out of screenshots, command history and logs.

**Compose** · Run `docker compose up -d --wait db` for PostgreSQL alone or `docker compose up --build` for the entire app. The first database startup runs [init.sql](../../infra/init.sql) to create the application role and its database. Changing credentials in the file later does not update an existing volume. Keep the original secrets or change the PostgreSQL credentials separately. Never remove a volume containing data you need.

**Existing installation** · Use an empty local PostgreSQL database. In a privileged local psql session, create a dedicated login and database. Use the generated `POSTGRES_PASSWORD` at the interactive password prompt. If an appropriate role and database already exist, configure those values instead.

```sql
CREATE ROLE nexus LOGIN NOSUPERUSER NOBYPASSRLS;
\password nexus
CREATE DATABASE nexus OWNER nexus;
```

The development role needs permission to create tables and test schemas in this database. Do not use a superuser or a role with BYPASSRLS. The test suite checks this property. Use separate migration and application roles before hosting.

| Variable | Purpose |
| --- | --- |
| `POSTGRES_HOST`, `POSTGRES_PORT` | Native API defaults to 127.0.0.1 and 5432. The container API uses db and 5432. |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Application database, login and secret. SQLAlchemy constructs the connection URL from these parts. |
| `POSTGRES_ADMIN_PASSWORD` | Separate bootstrap secret for the Compose database only. |
| `INTEGRATION_KEY` | URL-safe base64 Fernet key for credential fields and private Google, Career and GATE content. Keep the same key across restarts and store it separately from backups. |
| `COOKIE_SECURE` | Defaults to true when absent. The generated file explicitly disables it for local HTTP. |
| `INTERNAL_API_URL` | Next.js server only. Compose sets it to http://api:8015/v1. Native development uses http://127.0.0.1:8015/v1. The browser always connects to the latter. |

## Phase 11 upgrade

Stop the API and workers. Back up PostgreSQL and the original `INTEGRATION_KEY` separately. Keep the existing root `.env`. With the virtual environment active in `backend`, run `alembic upgrade head`, `alembic current` and `alembic check`. Expect revision `0010`. Rebuild the frontend and restart the API. There are no new dependencies or required provider keys.

The API starts the scheduler unless `NEXUS_WORKFLOW_WORKER=0`. The default `NEXUS_WORKFLOW_SECONDS=5` controls idle polling. See [worker operations](../workflows.md#worker-operations) before starting a separate process. Use [Workflows](http://127.0.0.1:3001/#workflows) to activate individual drafts. A downgrade to `0009` removes workflow data, history and notification records. It cannot undo previously approved actions.

## Phase 10 upgrade

Back up PostgreSQL and the root encryption key separately. Stop the API, retain the existing environment and run `alembic upgrade head` followed by `alembic check` from backend with the virtual environment active. Revision `0009` adds three owner-protected tables. Rebuild the web app, restart the API and open [Developer Intelligence](http://127.0.0.1:3001/#developer). GitHub remains optional. The [setup guide](../github-setup.md) covers the callback, read permissions and troubleshooting.

Before a downgrade, disconnect GitHub while the new routes still exist. Downgrading to 0008 drops repository snapshots, local milestones, alerts and handoffs. Downgrading alone cannot revoke an external grant.

## Phase 9 upgrade

Back up PostgreSQL and the encryption key separately. Keep the root `.env` and stop the API. Use the [existing migration steps](#apply-migrations) to reach `0008 (head)`. Run `alembic check` in backend. Rebuild Compose for English OCR support, or supply local English OCR data for native development. Keep the API running for queued files. No model token or vector extension is required.

Open [Knowledge Intelligence](http://127.0.0.1:3001/#knowledge). Upload a small text file. Wait for INDEXED, ask about a phrase in the file and inspect its source. See [knowledge configuration and troubleshooting](../knowledge.md) for model files, OCR, limits and privacy. A downgrade removes knowledge content, job history, embeddings, usage and collection assignments. The older document table retains filename, hash and page metadata. Restore from backup to recover the full library.

## Phase 8 upgrade

Back up PostgreSQL and preserve the root `.env` including `INTEGRATION_KEY`. The same key protects financial publication content, practice and preferences. No new packages, provider accounts or environment variables are required. With the API stopped, [apply migrations](#apply-migrations) through `0007`. Run `alembic current` and `alembic check` from backend. Downgrading to 0006 removes finance settings, versions and attempts. Existing study entries and reports remain.

Start the [API and frontend](../../README.md#native-development). Sign in at http://127.0.0.1:3001. Load reviewed publications or add a dated source in **RBI Intelligence → Library**. Open **Sources** to select Grade B General 2026, adjust alerts or enable feed and report intervals. Leave schedules off for offline use. Keep one API process running for scheduled work. Check your profile timezone first. Public checks require outbound HTTPS to [selected publishers](../financial-sources.md). Gmail leads require the existing optional [Google connection](../google-setup.md).

## Phase 7 upgrade

Revision `0006` added GATE. Follow the current upgrade instructions above to include subsequent revisions. Downgrading below 0006 discards profiles, materials and attempts. Shared study entries and reports have independent lifetimes.

Open **GATE Preparation → Set up GATE** and choose the actual paper and year. Enter the date only after checking your assigned session. Review older study entries before allocating blocks. Set unavailable dates, weekdays, review intervals and optional reporting time in **Profile**. The active profile controls scheduled reports while one API process is running. For paper coverage and imports see the [Phase 7 report](../phase-7-completion.md). Google is optional and uses the [existing setup](../google-setup.md).

## Phase 6 upgrade

Keep the existing root `.env`, database and `INTEGRATION_KEY`. Back up the database and encryption key separately. Apply [the migration commands](#apply-migrations) and confirm revision `0005` or later. The new revision extends opportunities and adds three protected tables for resume versions, scheduled state and career history. Downgrade removes these fields and tables. Restore a matching backup for a rollback to Phase 5 because its tracker understands fewer stages.

1. Confirm a resume in **Career Intelligence → Resumes**. Correct any missed headings and enter experience years yourself. Until confirmation, the app uses your self-reported workspace skills.
2. Under **Settings → Career preferences**, edit locations, roles, levels, employment types and learning interests. Add up to five permitted company boards. Use **Greenhouse** with slug `hackerrank` and employer **HackerRank** for [this public board](https://job-boards.greenhouse.io/hackerrank), or **Lever** with `drivetrain` and **Drivetrain** for [this board](https://jobs.lever.co/drivetrain). Confirm the employer name yourself, particularly for Lever. Enter the slug alone. No API key is needed.
3. Save, then select **Career Intelligence → Discovery → Check boards**. Inspect the result for each board. Network restrictions, a denied robots rule or an incomplete response can prevent import. Recheck manually after five minutes. Removing a board stops future reads and preserves its records.
4. Optionally enable the scheduler and choose daily or weekly reports. Defaults are 10:30 in Asia/Kolkata with the scheduler paused. Use a single running API process. Reminders appear in Career and its reports. No outbound notifications are sent.
5. For mail evidence, follow the [Google setup guide](../google-setup.md) and sync the authorized Inbox. Review a matched message before using its suggested reply. Discovery and matching also work without Google.

## Phase 5 upgrade

Keep the root `.env`, database and existing encryption key. Back up the database, then apply the migration commands below. Revision `0004` adds three forced-RLS tables without changing earlier task approvals. Downgrading it drops cached Google data and pending reviews. Disconnect before downgrading so Google access is revoked and the credential is removed from the existing integrations table.

Google is optional. Configure `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `GOOGLE_REDIRECT_URI` only on the server as described in the [Google setup guide](../google-setup.md). Use one local API process. Restart it after any environment changes.

## Phase 4 upgrade

Keep your existing database, encryption key and root environment file. Install the updated requirements because the HTTP client is now a runtime dependency. Run the migration commands below against the same database you used in Phase 3. Revision `0003` creates the owner-protected `chat_runs` table and enables local registry entries. Downgrading it discards run traces and disables the new capabilities. Back up your database first.

Use **Assistant** to try a local plan. Leave `NEXUS_PROVIDER` unset or set to `local` for the default. No provider account is required. See [all optional settings and privacy boundaries](../architecture/orchestration.md#optional-provider-configuration).

## Apply migrations

Use Python 3.13 and the [native setup commands](../../README.md#native-development). Activate the virtual environment, install `backend/requirements-dev.txt` and run these commands from `backend/`.

```sh
alembic upgrade head
alembic current
alembic check
python -m uvicorn app.main:app --host 127.0.0.1 --port 8015 --no-access-log --no-proxy-headers
```

Revision `0001` creates the 13 application tables, indexes, policies and seven registry rows. Revision `0002` adds four private tables with forced owner policies, profile preferences and two task fields. Existing tasks receive the Personal category and no deadline. For an upgrade from Phase 2, keep the same database and `.env`, apply `alembic upgrade head` and run `npm ci` in `frontend/`. Downgrading `0002` discards the new records, preferences, categories and dates. Compose applies pending migrations when starting the API. Native development requires an explicit upgrade. The test suite exercises upgrade, downgrade to base and re-upgrade in a fresh schema. **Downgrading this initial migration drops all application tables.** Back up any valued database before a schema change. Do not test downgrades on your working database.

Open a second terminal and run `npm ci` then `npm run dev` from `frontend/`. Browse to [the workspace](http://127.0.0.1:3001). Use 127.0.0.1 consistently. The API allows this exact web origin only. Do not mix localhost and 127.0.0.1 or expose these ports.

## API example

With the virtual environment active, run this in a local Python session after registration. The password is prompted without echoing it. Keep the client cookie jar in memory.

```python
from getpass import getpass
import httpx

with httpx.Client(base_url="http://127.0.0.1:8015/v1/",
                  headers={"X-Nexus-Request": "1"}) as api:
    api.post("auth/login", json={"email": input("Email "), "password": getpass()}).raise_for_status()
    task = api.post("tasks", json={"title": "Review the source page"}).raise_for_status().json()
    api.patch("tasks/" + task["id"], json={"completed": True}).raise_for_status()
    review = api.post("approvals", json={"action": "tasks.clear_completed"}).raise_for_status().json()
    # Reject the example review so no tasks are removed.
    api.post("approvals/" + review["id"] + "/decision", json={"decision": "reject"}).raise_for_status()
    api.post("auth/logout").raise_for_status()
```

Registration requires `display_name`, `email` and `password`. Login and registration set an HttpOnly cookie. Refresh rotates the cookie. A profile update requires both `display_name` and an IANA `timezone`. Task and approval lists accept a zero-based `offset` and return up to 50 items. PDF requests send the file bytes plus percent-encoded `X-Query` and `X-Filename` headers. No bearer token or vendor key is needed.

API failures return a JSON `detail` string. Expect 401 for an absent or expired session, 403 for a missing write header or disallowed origin, 404 for a missing or unowned item, 409 for conflicts, 413 for oversized input, 415 for invalid PDF media, 422 for validation, 429 for throttling and 503 for database or worker errors. Search timeouts return 504. [OpenAPI](http://127.0.0.1:8015/openapi.json) lists operations and types. The health route checks API liveness only.

## Verification

Follow [the checks](../../README.md#verification) with the same virtual environment active in both terminals. The database must be available. Browser tests start the production web build and API on ports 3001 and 8015. Both test suites create random, isolated schemas and remove them on normal exit. Avoid pointing development or test tools at production databases.
