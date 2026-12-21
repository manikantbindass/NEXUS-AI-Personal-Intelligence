#!/usr/bin/env bash
# Encrypted logical backup. Dedicated backup role must see all rows under FORCE RLS.
set -euo pipefail
umask 077
: "${PGSERVICE:?}" "${BACKUP_DIR:?}" "${AGE_RECIPIENT:?}" "${NEXUS_ENV:?}"
[[ $NEXUS_ENV =~ ^(staging|production)$ && $BACKUP_DIR == /* && $BACKUP_DIR != / ]]
[[ $(psql -XAt -v ON_ERROR_STOP=1 -c 'select current_database()') == "nexus_$NEXUS_ENV" ]]
mkdir -p "$BACKUP_DIR"
archive="$BACKUP_DIR/nexus-$NEXUS_ENV-$(date -u +%Y%m%dT%H%M%SZ).dump.age"
pg_dump --format=custom --no-owner --no-privileges | age -r "$AGE_RECIPIENT" -o "$archive.partial"
test -s "$archive.partial"
mv -n "$archive.partial" "$archive"
sha256sum "$archive" > "$archive.sha256"
# Expire only completed archives from this environment after a successful backup.
find "$BACKUP_DIR" -maxdepth 1 -type f \( -name "nexus-$NEXUS_ENV-????????T??????Z.dump.age" -o -name "nexus-$NEXUS_ENV-????????T??????Z.dump.age.sha256" \) -mtime +30 -delete
