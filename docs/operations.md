# Operating NEXUS AI

**Release is blocked.** This is a runbook for an authorized operator. No environment was provisioned. Obtain separate owner approval for publication, merging, staging and production. Do not use personal records in staging. Use [local development](setup/local-development.md) for ordinary work.

[Design](architecture/system-design.md) · [Security](security/security-model.md) · [Checklist](phase-12-completion.md) · [Workflows](workflows.md)

## 1. Choose isolated infrastructure

Use one small Linux host per environment with Docker Engine, Compose v2 supporting raw env files (2.30+), OpenSSH, Bash, GNU tools, curl and persistent encrypted disks. Choose managed PostgreSQL 17 with private access, pgvector, TLS certificate verification, storage encryption, point-in-time recovery and a supported complete export path under forced row security. Use separate clusters, identities, keys, domains and backup destinations for staging and production. Never copy development credentials. Codex is a development environment.

Use one API process with its scheduler and six other polling loops. No Redis or separate object store is required. PostgreSQL holds encrypted originals, parsed material, vectors, approvals and workflow checkpoints. Keep Caddy volumes persistent. Only Caddy publishes ports. Do not attach unrelated containers to this network.

This choice saves the cost of separate job infrastructure. Budget for two hosts, database storage, backups, egress, monitoring and a domain. Stop idle staging only after recording recovery state. Start with local routing and set hard provider spending caps before enabling a model. The configured runtime memory ceilings total 2.5 GiB plus host overhead. Image builds require additional memory and disk. Benchmark on the intended host. A single host has downtime during migrations and no automatic failover.

1. Choose a distinct lowercase hostname for each environment. Set the DNS A record to its host. Add AAAA only with working IPv6 connectivity. Allow inbound TCP 80 and 443 to Caddy. Restrict SSH to the authorized runner and operator network. Keep database and application ports private. Permit necessary certificate, time, package registry, database and selected provider traffic. Block access to instance metadata and unnecessary internal networks.
2. Use a dedicated `nexus` account with SSH keys and Docker access on each host. Docker control is privileged. Keep SSH host keys pinned from an independent channel. Never check in private keys, secrets or rendered Compose output. Use unique deployment keys for each environment.
3. Prepare managed database roles and secrets below. Take a snapshot before every change. Verify restoration and alert delivery before admitting users. Review [Caddy HTTPS requirements](https://caddyserver.com/docs/automatic-https) and validate public DNS, certificate renewal, redirect behavior and HTTPS before enabling accounts.

## 2. Database bootstrap

On the **staging cluster**, use a privileged operator connection and a private interactive psql terminal. Substitute `nexus_production` on the separate production cluster only after authorization. Generate independent long random passwords in a vault. Use interactive password prompts.

```sql
CREATE ROLE nexus_migrator LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
CREATE ROLE nexus_runtime LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
\password nexus_migrator
\password nexus_runtime
CREATE DATABASE nexus_staging OWNER nexus_migrator;
REVOKE ALL ON DATABASE nexus_staging FROM PUBLIC;
GRANT CONNECT ON DATABASE nexus_staging TO nexus_runtime;
\connect nexus_staging
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA public TO nexus_migrator;
CREATE EXTENSION IF NOT EXISTS vector;
```

Use a dedicated database with a clean public schema. Require the runtime role to be independent, with no other inherited or direct grants. Keep migrator access out of the running API. A managed service may require its console for owners, extensions and backup roles. If full exports under forced RLS are unavailable, use a tested full provider snapshot and restore procedure or choose another service. Never weaken row security to enable backups.

The release runs `alembic upgrade head`, `alembic check` and `python -m app.privileges` as the migrator after stopping application traffic. This last step reapplies explicit table grants. It grants no runtime schema creation or registry edits. Check the app connects as `nexus_runtime` and reports revision `0010`. Budget six persistent and four overflow connections plus separate operator, migration and backup capacity. Use direct TLS connections without transaction pooling. Allow five seconds for connections, pool checkout and lock waits, 25 seconds for hosted statements and 90 seconds idle in a transaction. Rehearse large migrations independently if these limits are too short.

## 3. Configuration reference

Create `/etc/nexus/staging` on the staging host, owned by the deploy user with mode 0700. For production use `/etc/nexus/production` on its own host. Write a single hostname without scheme to `domain`. Install the provider's **public** CA bundle as `db-ca.crt` so UID 10001 can read its bind mount. Use a secret manager to write separate mode 0600 files `runtime.env` and `migration.env` based on [the template](../infra/runtime.env.example). Use LF, one unquoted assignment per line, no interpolation, duplicates or spaces around equals. Do not source these files into a shell.

| Names | Meaning |
| --- | --- |
| `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_DB` | The same provider DNS name, port and exact stage database in both files. No local DB or IP alias. |
| `POSTGRES_USER`, `POSTGRES_PASSWORD` | Role for that file, `nexus_runtime` or `nexus_migrator`. Random unique password of at least 24 characters. No administrator credentials. |
| `INTEGRATION_KEY` | Stable Fernet key per environment. Generate with `Fernet.generate_key()` from Python cryptography into a private vault, never a build log. Escrow separately from backups. Both processes initialize the cipher. |
| `NEXUS_POOL_SIZE`, `NEXUS_RATE_LIMIT` | Defaults 6 and 180. Maximums 32 and 3000. Requests per IP per rolling minute, with a separate 20 for login, registration and password changes. In memory, per process. |
| `NEXUS_LIBRARY_MB`, `NEXUS_MODEL_REQUESTS` | Defaults 512 MiB of original Knowledge bytes per owner and 30 model opt-ins per owner per rolling 24 hours, including fallback. Maximums 102400 and 10000. Neither caps total DB size or provider spending. |
| `NEXUS_WORKFLOW_SECONDS` | Poll interval, 1–60 seconds, default 5. Retain a single scheduler. |
| `NEXUS_CHUNK_CHARS`, `NEXUS_CHUNK_OVERLAP`, `NEXUS_EMBEDDER` | Defaults 1000, 100 and local. The standard hosted image uses bundled local encoding and English OCR. Native ONNX requires the optional dependencies, verified artifacts and `NEXUS_EMBED_MODEL_DIR` per [Knowledge](knowledge.md). |
| `NEXUS_PROVIDER`, `NEXUS_MODEL` | Prefer `local`. Optional `openai` needs `OPENAI_API_KEY`. For `compatible` set `NEXUS_COMPATIBLE_URL`, `NEXUS_MODEL_HOST` and `NEXUS_COMPATIBLE_KEY` to a reviewed HTTPS endpoint, its exact DNS name and credential. Optional `NEXUS_INPUT_PRICE` and `NEXUS_OUTPUT_PRICE` are estimates per million tokens. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | Optional [Google web client](google-setup.md). Callback must be `https://<domain>/v1/google/callback`. |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_WEBHOOK_SECRET`, `GITHUB_READ_JOB_LOGS` | Optional [GitHub App](github-setup.md). Use independent random webhook secret of 32+ characters. Leave job logs disabled at 0. |
| `NEXUS_ENV`, `NEXUS_CONFIG`, `NEXUS_DOMAIN`, `RELEASE_SHA` | Set by the transfer script. Stage is staging or production. Config is the absolute directory above. SHA is the exact approved 40-character commit. |
| `PGSSLROOTCERT`, `COOKIE_SECURE`, `NEXUS_WORKFLOW_WORKER` | Hosted Compose injects the CA path for verify-full, true and 1. |
| `NEXT_PUBLIC_NEXUS_HOSTED`, `INTERNAL_API_URL` | Build and runtime flag 1, internal SSR endpoint `http://api:8015/v1`. No browser secrets. |

Keep providers, webhooks and model keys out of migration.env. Leave unused provider variables absent. Local-only defaults including the initialization administrator password are in [.env.example](../.env.example).

## 4. CI and manual release

1. Require review on protected main, restrict changes to workflows, and select both **NEXUS checks** jobs as required checks. Review branch rules after renaming the workflow. CI runs static checks, migration and drift checks, backend and browser tests, local container startup and signed-in smoke tests, hosted frontend checks, dependency audits, Gitleaks, shell syntax, Compose and Caddy validation. Inspect any failure before proceeding.
2. Pre-create GitHub environments named `staging` and `production`. Restrict both to protected main, require named reviewers, prevent self-approval and disable administrator bypass. See [GitHub environment controls](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments). Set environment variables `DEPLOY_HOST` and `NEXUS_DOMAIN`, and environment secrets `DEPLOY_KEY` and `KNOWN_HOSTS`. Use a host reachable from the authorized runner. Never use repository-wide fallback secrets. If independent review or policy visibility is unavailable, keep production disabled.
3. After explicit staging authorization, dispatch **Reviewed release** on main with **promote** off. Only a successful push check for the exact revision qualifies. The workflow transfers an archive over pinned SSH to `~/releases/<sha>-<run>-<attempt>`. The host builds the images, verifies both DB identities, stops traffic, migrates, reapplies grants and waits for services. It checks HTTPS health, readiness and login. This design includes downtime. Record the SHA, image IDs and prior release path. Host builds can differ across environments because base tags and transitive dependencies can move.
4. In that release directory, set the following shell variables for operator commands. Replace the revision with the reviewed value. The domain comes from the host file. Never print expanded Compose configuration.

```bash
export NEXUS_ENV=staging
export NEXUS_CONFIG="/etc/nexus/$NEXUS_ENV"
export NEXUS_DOMAIN="$(cat "$NEXUS_CONFIG/domain")"
export RELEASE_SHA="<approved-40-character-commit>"
stack=(docker compose -f compose.hosted.yaml)
"${stack[@]}" ps
"${stack[@]}" exec api python -m app.enroll
bash infra/watch.sh
```

5. Enroll only a verified test user in a private terminal. Check sign-in, renewal, logout and a second isolated user. Inspect browser cookies and CSP. Confirm `/internal/metrics` returns 404 externally. Upload a synthetic PDF, inspect a citation, restart the API and verify persistence. Schedule a briefing, wait for its report and inspect all seven workers. Verify denial before approval, replay protection, failed-run recovery, integrations with test accounts, backups and rollback. Do not send messages, create events or touch a real repository without specific authorization.
6. Only after explicit approval to request promotion, dispatch the same reviewed main revision with **promote** enabled. Staging repeats. Compare the SHA, changes, test results and fresh backup. The production policy check must see required reviewers with self-review blocked. Missing API access or policy is a stop condition. The independent reviewer must authorize production in GitHub. Repeat operator verification there with the production environment and no test side effects. The tag job creates `nexus-<run-id>` after automated smoke checks. If tagging alone fails, verify the running SHA and retry just the tag job. A tag alone cannot establish full release acceptance.

## 5. Backups, restoration and rollback

Set an operator-approved recovery target, measure it in staging and keep the results with the release. A nightly dump alone can lose a day of work. Enable managed point-in-time recovery with an independently tested retention window. Take a pre-migration snapshot and keep the previous release directory and **image IDs**. Preserve the encryption key version with a separate recovery custodian.

On a separate backup machine install matching PostgreSQL clients, Bash, GNU utilities and age. Configure a private libpq service in `~/.pg_service.conf` with the exact database, CA and `sslmode=verify-full`. Keep the password in mode 0600 `~/.pgpass`. Use a dedicated privileged export identity able to read every table under forced RLS. [PostgreSQL dump behavior](https://www.postgresql.org/docs/17/app-pgdump.html) requires particular care with row policies. Never use the API identity or an owner-filtered export.

Install the reviewed [backup script](../infra/backup.sh) at `/opt/nexus/infra/backup.sh`. Example staging crontab after provisioning the encrypted off-host mount, recipient and job alarms, using UTC on the backup machine.

```cron
PATH=/usr/local/bin:/usr/bin:/bin
NEXUS_ENV=staging
PGSERVICE=nexus_staging_backup
BACKUP_DIR=/srv/backups/staging
AGE_RECIPIENT=<replace-with-backup-public-recipient>
15 2 * * * /bin/bash /opt/nexus/infra/backup.sh
```

The script checks the database name, streams a custom dump to age, writes a checksum and prunes completed archives older than 30 full days after success. Use immutable storage with separate retention controls. Alert on command failure, leftover partial files, unavailable mounts and no new verified archive in 26 hours. Retain the private age key offline. A checksum detects damage but does not authenticate an untrusted backup.

### Recovery drill

1. Monthly and before releases, create an empty isolated cluster. Deny provider egress and stop all workers. Verify archive provenance, checksum, key versions and compatible extensions. Never restore over a live database.
2. Configure a service named `nexus_rehearsal` targeting a new empty database only. Use a privileged restore role able to create the extension and restore all rows. With the archive at its recorded path, run in Bash on the recovery machine.

```bash
set -euo pipefail
: "${ARCHIVE:?}" "${AGE_IDENTITY:?}"
sha256sum -c "$ARCHIVE.sha256"
test "$(psql -XAt 'service=nexus_rehearsal' -c 'select current_database()')" = nexus_rehearsal
age -d -i "$AGE_IDENTITY" "$ARCHIVE" |
  pg_restore --exit-on-error --single-transaction --no-owner --no-privileges --dbname='service=nexus_rehearsal'
```

3. With DBA review, transfer restored application table ownership to the migrator in this dedicated database, excluding extension objects. Restore the corresponding application key securely. For a full rehearsal use an isolated staging cluster with the expected stage database name and the same role layout. Reapply grants, check Alembic, verify forced policies and compare owner-specific counts, original file hashes, citations, queued runs and audit events. Never start workers against a restored database containing real external credentials without quarantining those connections.
4. Embeddings are stored as arrays. pgvector computes similarity over filtered rows. There is no separate vector service to restore. Check the extension, model version and dimensions. Use Knowledge re-index on affected originals, then inspect source pages. If originals are missing, recover them from a verified backup before re-indexing. There is no other object bucket in this architecture.
5. Reconcile revoked grants, expired sessions, deletions, missed schedules and provider-side outcomes before resuming. Never blindly replay sends or calendar changes. For disaster recovery, freeze traffic, preserve the failed system for investigation, restore to a new isolated target, verify the recovery point, switch the secret-managed database endpoint after approval and run the release checks. Record elapsed recovery time and any lost writes.

### Repeat the local synthetic drill

Use a clean checkout with a Windows `.venv`, installed development dependencies, pgvector Compose image and an unused loopback port 55438. Create a **fresh, test-only** environment file from [.env.example](../.env.example) at `.venv/phase12-verify/.env`. Set the port to 55438, leave DB name and role as nexus and supply newly generated development secrets as in [init_env.py](../scripts/init_env.py). Leave provider credentials unset. Use a clean PowerShell process without conflicting environment overrides. Avoid any existing project or volume of the same name.

```powershell
$dc = @('--env-file','.venv/phase12-verify/.env','-p','nexus-phase12-verify1220','-f','compose.yaml','-f','compose.pgvector.yaml')
docker compose @dc up -d --wait db
docker compose @dc exec -T db psql -U postgres -d nexus -v ON_ERROR_STOP=1 -c "CREATE EXTENSION vector"
docker compose @dc run --build --rm --no-deps api alembic upgrade head
pwsh -NoProfile -File scripts/recovery.ps1
```

Run each command only after the previous one succeeds. The [drill](../backend/tests/recovery_drill.py) creates synthetic records, exercises reads and restores a custom dump into a new `nexus_restore` database. It requires a fresh restore target. Remove only the confirmed disposable Compose project and its test volume after verification. This tests logical recovery. It does not exercise the hosted encrypted archive or managed snapshots.

### Failed release

Keep the edge stopped if a migration or access check fails. Do not retry blindly. Check the deployed revision, database version and last successful snapshot. If the previous code supports the current schema, enter the previous release directory, set its SHA and the same stage variables, verify the prior image IDs and run `docker compose -f compose.hosted.yaml up -d --no-build --wait api web edge`. Recheck readiness, login, ownership and scheduled work. If schema or data changed incompatibly, keep traffic frozen, restore and reconcile using the procedure above, then start the matching application version. Use a specific Alembic downgrade only after reviewing data loss and rehearsing it on a copy. Never run a blanket downgrade or remove persistent volumes to fix a failed release.

## 6. Monitoring and incidents

From the active release directory run [watch.sh](../infra/watch.sh) every minute through a supervised timer with the four operator variables from section 4. Update its working directory and revision after each release. Route nonzero exits and missed check-ins to an independent alert service. Configure independent HTTPS probes for `/login`, `/health` and `/ready` every minute, paging after two failures. Use managed alerts for database storage, connection saturation, CPU, memory, failed backups and certificate expiry. Test alert delivery with an approved staging drill. No external alert destination is configured by the repository.

| Signal | Interpretation and response |
| --- | --- |
| Health unavailable | Check DNS, TLS, edge, host and API process. Compare with private health. Retain redacted incident times. |
| Ready returns 503 | Check CA, database reachability, grants, schema 0010 and seven heartbeats younger than 240 seconds. Inspect container health and resource ceilings. A healthy poll loop can still have individual failed jobs. |
| API p95 above 2500 ms or 5xx at least 5% | Internal metrics sample at most 2,000 requests in five minutes, with at least ten for these alerts. Inspect pool wait, slow queries and polling load. Verify limits before increasing capacity. |
| Workflow or integration signal | Inspect recent failures in Workflows, including scheduled runs. Three failures in 15 minutes also raise a repeated-failure alert. Check authorization expiry, provider status and job history. Reconnect through Settings. Resolve the cause before a controlled retry. |
| Storage above 85% on root disk or provider capacity warning | Check the DB and Docker storage separately. Review growth, backups and document retention. The dashboard warns at 80% of an owner's library or opt-in allowance. |
| Login rejected, callback mismatch or throttling | Verify exact origin, trusted domain and browser cookie settings. A 429 generally requires waiting for the rolling window or reviewing the relevant dashboard quota. Never disable browser protections to troubleshoot. |

Internal `/internal/metrics` exposes recent latency, server errors, worker state and observed operation counts to the local API network. Keep it private. Process counters reset at restart and capture selected service responses, not full provider uptime. A recent error can clear on a later success or age out after 15 minutes. Monitor authentication expiry and account health in provider consoles as well. Keep aggregate logs private and rotate them. Docker caps each service log at three 10 MB files. Avoid verbose trace and access logging.

For suspected compromise, stop external traffic and jobs, preserve restricted evidence, isolate the affected account, revoke sessions and provider grants, and rotate exposed credentials. Check audit events, provider records and the backup timeline. Notify the owner through an approved channel. Restore a reviewed revision, repeat the isolation and release checks and document impact and follow-up. Never copy secrets into a ticket.

## 7. Retention, deletion and key changes

- Default operating policy for a personal deployment is to retain workspace records until the owner removes them. Review stale data, reports, chat, expired sessions and audit retention monthly. Configure a documented retention period for off-host logs and snapshots. No universal automated purge is implemented. Provider-specific cleanup still applies.
- In Knowledge delete a source, then verify it is absent from search and chunks, re-index jobs and source views cannot restore it. Inspect separately saved reports, excerpts and exports for copies. Temporary Research Library searches do not create a durable original.
- Account removal requires verified identity and an explicit deletion request. Disconnect Google and GitHub, revoke grants, pause schedules and freeze application traffic. An authorized DBA must verify the exact user UUID, inspect dependent counts, revoke all sessions and delete the matching users row inside a reviewed transaction with appropriate privileges. Require exactly one target. Check cascades and residual data before commit. Audit records can retain target IDs with a null owner. Review those under the retention policy. Track erasure requests outside the restored data until all backups age out. Test this process in staging first.
- Rotate deployment keys, database credentials, model keys and OAuth secrets separately. Update the vault and service files, recreate affected services, verify access and revoke old grants. Coordinate webhook secret changes with the provider. Preserve the prior application encryption key until old backups expire. Simply replacing `INTEGRATION_KEY` makes existing encrypted records unreadable. Rotation requires a reviewed offline re-encryption migration covering every encrypted column and original, a recovery drill and a maintenance window. This tool is not included.
