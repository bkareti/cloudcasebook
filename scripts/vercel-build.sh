#!/usr/bin/env bash
# Vercel build: apply database migrations, optionally load /content, then build Next.js.
# Vercel runs `npm run vercel-build` instead of `npm run build` when this script exists.
# Needs DATABASE_URL (pooled) and DATABASE_URL_UNPOOLED (direct), which the Neon integration sets.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -z "${DATABASE_URL_UNPOOLED:-${DATABASE_URL:-}}" ]; then
  echo "✖ DATABASE_URL is not set. Connect a Neon database to this Vercel project (Storage tab)." >&2
  exit 1
fi

echo "▶ Applying migrations (prisma migrate deploy)…"
npx prisma migrate deploy

if [ "${SEED_ON_BUILD:-false}" = "true" ]; then
  echo "▶ Loading /content into the database (SEED_ON_BUILD=true)…"
  npx prisma db seed
else
  echo "ℹ Skipping content seed (set SEED_ON_BUILD=true to load /content on deploy)."
fi

echo "▶ Building Next.js…"
npx next build
