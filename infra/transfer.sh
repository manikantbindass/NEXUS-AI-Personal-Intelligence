#!/usr/bin/env bash
# Called only by the manual environment-gated workflow.
set -euo pipefail
umask 077
[[ "$GITHUB_SHA" =~ ^[0-9a-f]{40}$ && "$(git rev-parse HEAD)" == "$GITHUB_SHA" ]]
[[ "$NEXUS_ENV" =~ ^(staging|production)$ ]]
[[ "$NEXUS_DOMAIN" =~ ^[a-z0-9.-]+$ && "$DEPLOY_HOST" =~ ^[a-z0-9][a-z0-9.-]+$ ]]
[[ "$GITHUB_RUN_ID" =~ ^[0-9]+$ && "$GITHUB_RUN_ATTEMPT" =~ ^[0-9]+$ ]]
key=$(mktemp)
hosts=$(mktemp)
trap 'rm -f -- "$key" "$hosts"' EXIT
printf '%s\n' "$DEPLOY_KEY" > "$key"
printf '%s\n' "$KNOWN_HOSTS" > "$hosts"
unset DEPLOY_KEY KNOWN_HOSTS
target="releases/$GITHUB_SHA-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT"
git archive --format=tar HEAD | ssh -T -i "$key" -o BatchMode=yes -o IdentitiesOnly=yes \
  -o StrictHostKeyChecking=yes -o UserKnownHostsFile="$hosts" "nexus@$DEPLOY_HOST" \
  "set -eu; umask 077; mkdir -p releases; mkdir '$target'; cd '$target'; umask 022; tar -xf -; export NEXUS_CONFIG=/etc/nexus/$NEXUS_ENV NEXUS_ENV=$NEXUS_ENV NEXUS_DOMAIN=$NEXUS_DOMAIN RELEASE_SHA=$GITHUB_SHA; bash infra/release.sh"
