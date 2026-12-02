/**
 * Loads /content into the database (idempotent upsert by slug).
 *   npx prisma db seed                 load tags.json and every cloud whose content changed since the last seed
 *   npx prisma db seed -- --force      load everything, changed or not (same as FORCE_SEED=true)
 *   npx prisma db seed -- --prune      load everything and delete DB rows whose slug no longer exists in /content
 * Change detection: each unit (tags.json, one cloud folder) has a fingerprint of its content plus the
 * loader code (src/lib/content/fingerprint.ts), saved in ContentSyncState once that unit commits.
 * A cloud missing from the database is always loaded.
 * StudyProgress is never modified (except rows of entities removed with --prune).
 */
import "dotenv/config";
import path from "node:path";
import { TAGS_UNIT, cloudUnit, contentFingerprints } from "@/lib/content/fingerprint";
import { loadContentDir } from "@/lib/content/files";
import { applyBundle, type ApplyStats } from "@/lib/content/sync";
import { createPrismaClient } from "@/lib/db";

function addStats(total: ApplyStats | null, next: ApplyStats): ApplyStats {
  if (!total) return next;
  for (const group of Object.keys(next) as (keyof ApplyStats)[]) {
    const sum = total[group] as unknown as Record<string, number>;
    for (const [field, value] of Object.entries(next[group])) sum[field] = (sum[field] ?? 0) + value;
  }
  return total;
}

async function main() {
  const prune = process.argv.includes("--prune");
  const force = prune || process.argv.includes("--force") || process.env.FORCE_SEED === "true";
  const dir = path.resolve(process.cwd(), "content");
  const { bundle, errors, files } = await loadContentDir(dir);
  if (!bundle) {
    console.error(`✖ Content validation failed (${errors.length} issue(s)) in ${files} file(s):`);
    errors.forEach((e) => console.error(`  - ${e}`));
    process.exit(1);
  }

  const prisma = createPrismaClient();
  try {
    const started = Date.now();
    const prints = await contentFingerprints(bundle);
    const [saved, present] = await Promise.all([
      prisma.contentSyncState.findMany(),
      prisma.cloud.findMany({ select: { slug: true } }),
    ]);
    const lastHash = new Map(saved.map((r) => [r.key, r.hash]));
    const inDb = new Set(present.map((c) => c.slug));
    const changed = (key: string) => force || lastHash.get(key) !== prints.get(key);
    const record = (key: string) => {
      const hash = prints.get(key)!;
      return prisma.contentSyncState.upsert({
        where: { key },
        create: { key, hash },
        update: { hash, syncedAt: new Date() },
      });
    };

    let stats: ApplyStats | null = null;
    const loaded: string[] = [];
    let skipped = 0;

    if (changed(TAGS_UNIT) || inDb.size === 0) {
      stats = addStats(stats, await applyBundle(prisma, { ...bundle, clouds: [] }, { prune }));
      await record(TAGS_UNIT);
      loaded.push("tags");
    } else skipped++;

    for (const cb of bundle.clouds) {
      const key = cloudUnit(cb.cloud.slug);
      if (!changed(key) && inDb.has(cb.cloud.slug)) {
        skipped++;
        continue;
      }
      stats = addStats(stats, await applyBundle(prisma, { ...bundle, tags: [], clouds: [cb] }, { prune }));
      await record(key);
      loaded.push(cb.cloud.slug);
    }

    const secs = ((Date.now() - started) / 1000).toFixed(1);
    if (!stats) {
      console.log(`✔ Content unchanged since the last seed: skipped ${skipped} unit(s) in ${secs}s. Use --force or FORCE_SEED=true to reload.`);
      return;
    }
    console.log(
      `✔ Seeded ${loaded.length} changed unit(s) (${loaded.join(", ")}), skipped ${skipped} unchanged, from ${files} file(s) in ${secs}s${prune ? " (prune on)" : ""}`,
    );
    console.table({
      tags: stats.tags,
      clouds: stats.clouds,
      concepts: stats.concepts,
      implementations: stats.implementations,
      questions: stats.questions,
    });
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
