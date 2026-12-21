#!/usr/bin/env bash
# Run only on the approved host from the reviewed release directory.
set -euo pipefail
umask 077
: "${NEXUS_ENV:?}" "${RELEASE_SHA:?}" "${NEXUS_DOMAIN:?}" "${NEXUS_CONFIG:?}"
[[ $NEXUS_ENV =~ ^(staging|production)$ && $RELEASE_SHA =~ ^[a-f0-9]{40}$ ]]
[[ $NEXUS_CONFIG == "/etc/nexus/$NEXUS_ENV" ]]
[[ $(<"$NEXUS_CONFIG/domain") == "$NEXUS_DOMAIN" ]]
for file in runtime.env migration.env; do
  [[ -f "$NEXUS_CONFIG/$file" && ! -L "$NEXUS_CONFIG/$file" ]]
  awk -F= '/^($|#)/ {next} !/^[A-Z_]+=/ || seen[$1]++ {exit 1}' "$NEXUS_CONFIG/$file"
  grep -qx "POSTGRES_DB=nexus_$NEXUS_ENV" "$NEXUS_CONFIG/$file"
  [[ $(stat -c %a "$NEXUS_CONFIG/$file") == 600 ]]
done
grep -qx 'POSTGRES_USER=nexus_runtime' "$NEXUS_CONFIG/runtime.env"
grep -qx 'POSTGRES_USER=nexus_migrator' "$NEXUS_CONFIG/migration.env"
for key in POSTGRES_HOST POSTGRES_PORT; do
  value=$(grep "^$key=." "$NEXUS_CONFIG/runtime.env")
  grep -Fxq "$value" "$NEXUS_CONFIG/migration.env"
done
stack=(docker compose -f compose.hosted.yaml)
"${stack[@]}" config --quiet
"${stack[@]}" build --pull api web
for service in api migrate; do
  "${stack[@]}" --profile maintenance run --rm --no-deps "$service" python -c '
from app.config import HOSTED, DATABASE
from app.database import engine
with engine.connect() as conn:
    row = conn.exec_driver_sql("SELECT current_database(), current_user, rolsuper, rolbypassrls FROM pg_roles WHERE rolname=current_user").one()
    if not HOSTED or tuple(row) != (DATABASE.database, DATABASE.username, False, False):
        raise SystemExit("Database preflight failed")'
done
"${stack[@]}" stop edge web api
"${stack[@]}" --profile maintenance run --rm --no-deps migrate
"${stack[@]}" --profile maintenance run --rm --no-deps migrate alembic check
"${stack[@]}" --profile maintenance run --rm --no-deps migrate python -m app.privileges
"${stack[@]}" up -d --no-build --wait --wait-timeout 240 api web edge
for path in health ready login; do
  curl --fail --silent --show-error --retry 8 --retry-all-errors --max-time 10 "https://$NEXUS_DOMAIN/$path" -o /dev/null
done
printf 'Verified release %s on %s\n' "$RELEASE_SHA" "$NEXUS_ENV"
