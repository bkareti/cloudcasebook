# Cloud Casebook

A study and reference app for Salesforce architects. Each cloud has four parts: **concepts**, **real-world implementations** (realistic composites, labelled as such), **integrations**, and an **interview question bank** with a practice mode. Service Cloud is the first cloud. The data model is cloud-agnostic, so adding Sales Cloud, Experience Cloud or Public Sector needs content only, not code.

- Read pages are public and marked `noindex`.
- One admin, protected by `ADMIN_PASSWORD`, can edit content, export and import it as JSON, and save practice ratings.
- Content lives in Git under `/content` and is loaded into Postgres by the seed.

Stack: Next.js 16 (App Router), TypeScript (strict), Tailwind CSS 4, PostgreSQL with Prisma 7, Mermaid 11 (rendered client-side), react-markdown with remark-gfm, and Zod 4.

---

## 1. Local setup

**Prerequisites:** Node.js 20.19 or newer, and Docker Desktop (or any local PostgreSQL 14+).

```bash
cp .env.example .env
#   Set ADMIN_PASSWORD to a long passphrase.
#   Set ADMIN_SESSION_SECRET with: openssl rand -base64 32
npm install            # also runs `prisma generate`
npm run db:up          # starts Postgres 16 in Docker on localhost:5432
npm run db:init        # creates and applies migrations, including the CHECK constraints
npx prisma db seed     # loads /content into the database
npm run dev            # http://localhost:3000   (admin: /admin)
```

### Verify everything in one go

```bash
bash scripts/verify-phase2.sh
```

This script runs the following, in order, against the local database: install, database start, migrate, constraint check, seed, seed counts, diagram parse check, content check, admin smoke test, lint, type check and production build. Full output goes to `verify-phase2.log` (gitignored). It refuses to run if `DATABASE_URL` is not `localhost`.

### Useful scripts

| Command | What it does |
|---|---|
| `npm run db:init` | First run: generates the `init` migration, appends `prisma/sql/check-constraints.sql`, and applies it. Later runs: `prisma migrate dev`. Local databases only. |
| `npx prisma db seed` | Upserts `/content` by slug, so your practice progress is kept. It loads only the clouds whose files (or the loader code) changed since the last seed; add `-- --force` to reload everything, or `-- --prune` to reload everything and delete database rows that no longer have a file. |
| `npm run check:seed` | Prints counts and checks the Service Cloud minimums. |
| `npm run check:diagrams` | Parses every stored Mermaid diagram (`-- --files` checks `/content` instead of the database). |
| `npm run check:content` | Validates `/content` against the Zod schemas and completeness rules (`-- --list-verify` lists every `[verify]` marker). |
| `npm run check:constraints` | Confirms the three CHECK constraints exist. |
| `npm run smoke:admin` | Creates a draft implementation, an integration and a question through the admin mutations. Checks they appear in the read queries and the JSON export, then deletes them. |
| `npm run content:pull -- <export.json>` | Writes an admin export back into `/content` files (or `-- --from-db`). |
| `npm run lint` / `typecheck` / `build` | Quality gates. |

> Pages are rendered on request (`force-dynamic`), so `npm run build` doesn't need a database.

---

## 2. Adding content

Content is canonical in Git. Each entity is one JSON file, and the file name must match its slug.

```
content/
  tags.json                                   { "tags": [{ "slug", "label" }] }
  service-cloud/
    cloud.json                                cloud overview and concept-map Mermaid
    concept.<slug>.json                       one concept
    impl.<slug>.json                          one implementation, with entities, integrations, decisions and talk track
    question.<slug>.json                      one interview question with ≥2 follow-ups
```

The schemas live in `src/lib/content/schema.ts`. Unknown keys are rejected.

**Workflow A: edit files.** Add or change a file, run `npm run check:content`, then `npx prisma db seed`.

**Workflow B: edit in the admin.** Use `/admin` to create or edit, then **Admin → Export / import → Download JSON**. Run `npm run content:pull -- ~/Downloads/cloud-casebook-export-*.json` to write the changes back into `/content`, review the Git diff, and commit. This round trip keeps production edits from drifting away from Git.

**Templates:** `templates/cloud-import-template.json` is a valid starter bundle (Experience Cloud) and `templates/CONTENT_GUIDE.md` documents every field, allowed value and target size.

**Import:** **Admin → Export / import** accepts a bundle. It shows a dry-run diff (new / changed / unchanged) before anything is applied.

**Accuracy conventions**
- Write `[verify]` or `[verify: note]` inline for anything you aren't sure is current. It renders as an amber chip, and the admin dashboard counts the markers.
- Implementations are realistic composites. Keep `isComposite: true`. Don't invent customer names, statistics or limits.
- An implementation can be saved as a draft from the admin. It counts as complete when it has ≥1 data entity, ≥4 integrations, ≥3 decisions and a talk track.

---

## 3. Adding a cloud

No code changes are needed.

1. Create `content/<cloud-slug>/cloud.json`, copying the shape of `content/service-cloud/cloud.json`. Write the `introduction` (Markdown) as a plain-language orientation: what the cloud is, how it differs from the others, who uses it, when you need it, and the questions an architect asks first. It's shown as "Start here" on the cloud page. Use `"status": "PLANNED"` while you're building it, and `"ACTIVE"` once it's ready.
2. Add `concept.*.json`, `impl.*.json` and `question.*.json` files. Add new tags to `content/tags.json`.
3. Run `npm run check:content`, then `npx prisma db seed`.

The cloud appears in the sidebar, on the home page and in the question-bank filters. Alternatively, create it under **Admin → Clouds → New** and add content from there. To show a planned cloud on the home page before it has content, add it to `src/config/roadmap.ts`.

**Salesforce Core tracks** (platform topics such as Apex & triggers) use exactly the same files. Set `"kind": "CORE"` in `cloud.json` and the track appears under **Salesforce Core** in the sidebar and on the home page. Core tracks have smaller minimums in `check:seed` (≥6 concepts, ≥10 questions, 1–5 must-prepare) and don't need implementations. Planned tracks are listed in `ROADMAP_CORE` in `src/config/roadmap.ts`.

---

## 4. Deploying to Vercel (with Neon Postgres)

Production: Vercel (Next.js) + Neon Postgres. Every push to `main` deploys; pull requests get preview deployments.

1. **Import the GitHub repository in Vercel.** Framework preset: Next.js. Leave the build command empty: Vercel runs `npm run vercel-build` (`scripts/vercel-build.sh`), which applies migrations, optionally loads `/content`, then runs `next build`. `postinstall` runs `prisma generate`.
2. **Add a database:** Vercel → Storage → Marketplace → **Neon** → connect it to the project (all environments). The integration sets `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (direct, used by migrations). Pick a region close to your Vercel Functions region.
3. **Environment variables** (Vercel → Settings → Environment Variables; never commit them):

   | Variable | Value |
   |---|---|
   | `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Set by the Neon integration |
   | `ADMIN_PASSWORD` | A long passphrase |
   | `ADMIN_SESSION_SECRET` | `openssl rand -base64 32`. Changing it signs the admin out. |
   | `SEED_ON_BUILD` | `true` to load `/content` on every deploy (see below) |
   | `FORCE_SEED` | Optional. `true` reloads every cloud on the next deploy, changed or not |
   | `NEXT_PUBLIC_SITE_URL` | Your public URL, for example `https://cloudcasebook.com` (defaults to the Vercel production URL) |
   | `ALLOW_INDEXING` | Optional. Default: production is indexed, previews and local builds are not |
   | `NEXT_PUBLIC_SITE_NAME` | Optional |

4. **Deploy.** The first build creates the tables (including the CHECK constraints in the committed migrations) and, with `SEED_ON_BUILD=true`, loads every cloud. Then open `/admin/login`.

**Content workflow.** With `SEED_ON_BUILD=true`, git is the source of truth: add or change files in `/content`, push, and the deploy upserts them (it never deletes; run `npx prisma db seed -- --prune` deliberately for removals). Each deploy reloads only the clouds whose `/content` files changed, using fingerprints stored in the `ContentSyncState` table, so a push with no content changes skips the seed in a second or two; set `FORCE_SEED=true` for one deploy to reload everything. Edits made in the live admin are overwritten the next time that cloud's files change in git, so export them back into `/content` first (`npm run content:pull`). Turn `SEED_ON_BUILD` off if you prefer the live admin to be the source of truth.

**Schema changes.** Change `schema.prisma`, run `npm run db:init -- <change>` locally, commit the migration; the next deploy applies it with `prisma migrate deploy`.

**Custom domain.** Vercel → Settings → Domains → add the domain, then create the DNS records Vercel shows at your registrar. Set `NEXT_PUBLIC_SITE_URL` to it.

---

## 5. Security notes

- `src/proxy.ts` gates `/admin/*` and `/api/admin/*`. Every Server Action and admin API route also re-checks the session itself.
- The admin session is an HMAC-signed, `httpOnly`, `SameSite=Lax` cookie with a 12-hour lifetime (`Secure` in production). The password is compared in constant time, and failed logins are delayed.
- Confidence ratings and readiness are stored in each visitor's browser (localStorage). Nothing about visitors is stored on the server, and there are no accounts.
- Responses send `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, HSTS and a restrictive `Permissions-Policy`. `/admin` and `/api` always send `X-Robots-Tag: noindex`; the public pages are indexed only in production (`src/lib/site.ts`), with `robots.txt` and `sitemap.xml` generated by the app. Mermaid runs with `securityLevel: "strict"`.
- `.env` is gitignored. Only `.env.example` is committed.

## 6. Project layout

```
src/app/                 public pages, admin (protected), API routes
src/components/          UI, Mermaid and Markdown renderers, admin forms
src/lib/content/         Zod schemas, file loader, DB sync, export mappers
src/lib/admin/           admin input schemas, mutations, defaults
src/lib/queries.ts       read-side queries
prisma/                  schema, migrations, CHECK constraint SQL, seed
scripts/                 checks, smoke test, content pull, verification
content/                 canonical content (JSON)
```
