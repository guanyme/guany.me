#!/usr/bin/env bash
set -euo pipefail

pnpm build
git diff --exit-code HEAD -- src/routeTree.gen.ts
pnpm check

exec node scripts/test-built-worker.mjs
