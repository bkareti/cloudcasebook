#!/usr/bin/env bash
# Creates and applies the database migrations.
#  - First run (no migrations yet): generates the initial migration from schema.prisma,
#    appends the CHECK constraints from prisma/sql/check-constraints.sql, then applies it.
#  - Later runs: plain `prisma migrate dev`.
# Local databases only. For production use `npm run db:deploy`.
set -euo pipefail
cd "$(dirname "$0")/.."

# Safety: never run `migrate dev` against a non-local database.
if [ -f .env ]; then set -a; . ./.env; set +a; fi
target="${DATABASE_URL_UNPOOLED:-${DATABASE_URL:-}}"
case "$target" in
  *@localhost[:/]*|*@127.0.0.1[:/]*) ;;
  *) echo "✖ Refusing to run: the migration URL is not a local database. Use 'npm run db:deploy' deliberately for remote databases."; exit 2 ;;
esac

if ! ls prisma/migrations/*_init/migration.sql >/dev/null 2>&1; then
  echo "▶ Creating initial migration (create-only)…"
  npx prisma migrate dev --name init --create-only
  init_file=$(ls prisma/migrations/*_init/migration.sql | head -n1)
  cat prisma/sql/check-constraints.sql >> "$init_file"
  echo "▶ Appended CHECK constraints to $init_file"
fi

echo "▶ Applying migrations…"
# Name new migrations automatically (non-interactive). Pass a name to override: bash scripts/db-init.sh add_x
npx prisma migrate dev --name "${1:-update}"
npx prisma generate
