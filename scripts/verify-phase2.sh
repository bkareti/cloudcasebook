#!/usr/bin/env bash
# Phase 2 verification: runs every "done when" command in order against the LOCAL database
# and writes the full output to verify-phase2.log (gitignored). Each step's exit code is
# recorded; the run continues after a failure so the log shows the complete picture.
#   bash scripts/verify-phase2.sh
set -uo pipefail
cd "$(dirname "$0")/.."
LOG="verify-phase2.log"
: > "$LOG"
declare -a RESULTS=()
FAILED=0

say() { echo "$@" | tee -a "$LOG"; }

step() {
  local name="$1"; shift
  say ""
  say "════════ $name"
  say "\$ $*"
  local start=$SECONDS
  "$@" 2>&1 | tee -a "$LOG"
  local code=${PIPESTATUS[0]}
  local secs=$((SECONDS - start))
  if [ "$code" -eq 0 ]; then RESULTS+=("PASS  $name (${secs}s)"); else RESULTS+=("FAIL  $name (exit $code, ${secs}s)"); FAILED=1; fi
  say "──────── exit $code"
  return "$code"
}

say "Cloud Casebook: verification"
say "Started: $(date -u '+%Y-%m-%dT%H:%M:%SZ')   Host: $(uname -sm)"

# 1. Toolchain
say "node $(node -v 2>/dev/null || echo 'MISSING')   npm $(npm -v 2>/dev/null || echo 'MISSING')"
node -e 'const [a,b]=process.versions.node.split(".").map(Number); process.exit(a>20||(a===20&&b>=19)?0:1)' \
  || { say "✖ Node 20.19 or newer is required."; exit 1; }

# 2. Environment
if [ ! -f .env ]; then
  say "✖ .env not found. Run: cp .env.example .env, then set ADMIN_PASSWORD and ADMIN_SESSION_SECRET (openssl rand -base64 32)."
  exit 1
fi
set -a; . ./.env; set +a
[ -n "${ADMIN_PASSWORD:-}" ] || { say "✖ ADMIN_PASSWORD is empty in .env"; exit 1; }
[ "${#ADMIN_SESSION_SECRET}" -ge 32 ] || { say "✖ ADMIN_SESSION_SECRET must be at least 32 characters"; exit 1; }
case "${DATABASE_URL:-}" in
  *@localhost[:/]*|*@127.0.0.1[:/]*) say "✔ .env present; DATABASE_URL is local" ;;
  *) say "✖ DATABASE_URL is not a local database. This script only runs against localhost."; exit 1 ;;
esac

# 3. Install and database
step "npm install" npm install || exit 1
if command -v docker >/dev/null 2>&1; then
  step "Start Postgres (docker compose)" npm run db:up || exit 1
else
  say "ℹ docker not found: assuming a local Postgres is already running at DATABASE_URL"
fi
step "prisma migrate dev (+ CHECK constraints)" bash scripts/db-init.sh || exit 1
step "CHECK constraints present" npm run check:constraints

# 4. Seed and content checks
step "prisma db seed" npx prisma db seed
step "Seed check (counts)" npm run check:seed
step "Diagram check (every stored diagram)" npm run check:diagrams
step "Content check (files)" npm run check:content
step "Admin write path smoke test" npm run smoke:admin

# 5. Code quality and build
step "Lint" npm run lint
step "Type check" npm run typecheck
step "Build" npm run build

say ""
say "════════ Summary"
for r in "${RESULTS[@]}"; do say "$r"; done
say "Finished: $(date -u '+%Y-%m-%dT%H:%M:%SZ')"
if [ "$FAILED" -eq 0 ]; then say "✔ ALL STEPS PASSED"; else say "✖ SOME STEPS FAILED (see above)"; fi
exit "$FAILED"
