#!/usr/bin/env bash
# Run from the active release with its environment. Nonzero exit feeds the host alarm.
set -euo pipefail
: "${NEXUS_DOMAIN:?}"
curl -fsS --max-time 8 "https://$NEXUS_DOMAIN/ready" >/dev/null
docker compose -f compose.hosted.yaml exec -T api python -c '
import json,sys,urllib.request
with urllib.request.urlopen("http://127.0.0.1:8015/internal/metrics",timeout=8) as r:
    data=json.load(r)
print(json.dumps(data))
sys.exit(int(bool(data["alerts"])))'
df -P / | awk 'NR==2 {if (int($5)>=85) {print "Host storage above threshold";exit 1}}'
docker compose -f compose.hosted.yaml stats --no-stream --format json
