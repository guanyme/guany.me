#!/usr/bin/env bash
set -euo pipefail

pnpm build
git diff --exit-code HEAD -- src/routeTree.gen.ts
pnpm check
pnpm test:properties

preview_url=http://127.0.0.1:4179
preview_log=$(mktemp)
preview_env=$(mktemp)
set --
if [[ -n ${GITHUB_TOKEN:-} ]]; then
  printf 'GITHUB_TOKEN=%s\n' "$GITHUB_TOKEN" >"$preview_env"
  set -- --env-file "$preview_env"
fi
pnpm exec wrangler dev --local --ip 127.0.0.1 --port 4179 --inspector-port 0 "$@" >"$preview_log" 2>&1 &
preview_pid=$!
cleanup() {
  kill "$preview_pid" 2>/dev/null || true
  wait "$preview_pid" 2>/dev/null || true
  unlink "$preview_log"
  unlink "$preview_env"
}
trap cleanup EXIT

for ((attempt = 0; attempt < 45; attempt++)); do
  if curl --fail --silent --max-time 2 "$preview_url/robots.txt" >/dev/null; then
    WORKER_PREVIEW_URL="$preview_url" pnpm test:routes || { cat "$preview_log"; exit 1; }
    exit 0
  fi
  if ! kill -0 "$preview_pid" 2>/dev/null; then break; fi
  sleep 1
done

cat "$preview_log"
exit 1
