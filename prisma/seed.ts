/**
 * Loads /content into the database (idempotent upsert by slug).
 *   npx prisma db seed                 upsert everything; never deletes
 *   npx prisma db seed -- --prune      also delete DB rows whose slug no longer exists in /content
 * StudyProgress is never modified (except rows of entities removed with --prune).
 */
import "dotenv/config";
import path from "node:path";
import { loadContentDir } from "@/lib/content/files";
import { applyBundle } from "@/lib/content/sync";
import { createPrismaClient } from "@/lib/db";

async function main() {
  const prune = process.argv.includes("--prune");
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
    const stats = await applyBundle(prisma, bundle, { prune });
    console.log(`✔ Seeded ${files} content file(s) in ${((Date.now() - started) / 1000).toFixed(1)}s${prune ? " (prune on)" : ""}`);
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
