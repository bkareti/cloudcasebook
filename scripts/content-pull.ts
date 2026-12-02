/**
 * Writes an export bundle into /content so admin edits can be committed to Git (DB → Git).
 *   npm run content:pull -- path/to/cloud-casebook-export.json   from a downloaded export
 *   npm run content:pull -- --from-db                                straight from DATABASE_URL
 * Never deletes files. Files no longer present in the bundle are listed for you to review.
 * tags.json is merged, so a bundle with a single cloud keeps the tags other clouds use.
 */
import "dotenv/config";
import { promises as fs } from "node:fs";
import path from "node:path";
import { writeContentDir } from "@/lib/content/files";
import { bundleReferenceIssues, bundleSchema, formatIssues, type Bundle } from "@/lib/content/schema";
import { exportBundle } from "@/lib/content/sync";
import { createPrismaClient } from "@/lib/db";

async function main() {
  const args = process.argv.slice(2);
  let bundle: Bundle;
  if (args.includes("--from-db")) {
    const prisma = createPrismaClient();
    try {
      bundle = await exportBundle(prisma);
    } finally {
      await prisma.$disconnect();
    }
  } else {
    const file = args.find((a) => !a.startsWith("--"));
    if (!file) {
      console.error("Usage: npm run content:pull -- <export.json> | --from-db");
      process.exit(2);
    }
    const parsed = bundleSchema.safeParse(JSON.parse(await fs.readFile(path.resolve(file), "utf8")));
    if (!parsed.success) {
      console.error("✖ Export file is not a valid bundle:");
      formatIssues(parsed.error).forEach((e) => console.error(`  - ${e}`));
      process.exit(1);
    }
    bundle = parsed.data;
  }
  const refs = bundleReferenceIssues(bundle);
  if (refs.length) {
    console.error("✖ Bundle has reference issues:");
    refs.forEach((e) => console.error(`  - ${e}`));
    process.exit(1);
  }
  const { written, orphaned } = await writeContentDir(bundle, path.resolve(process.cwd(), "content"));
  console.log(`✔ Wrote ${written.length} file(s) under content/. Review with: git diff content/`);
  if (orphaned.length) {
    console.warn(`⚠ ${orphaned.length} file(s) are not in the bundle. Delete them yourself if intended:`);
    orphaned.forEach((f) => console.warn(`  - ${f}`));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
