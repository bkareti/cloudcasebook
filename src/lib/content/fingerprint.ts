// Content fingerprints for change detection during `prisma db seed`.
// Each unit (the tags file, one cloud folder) gets a SHA-256 of its parsed content plus the
// loader code, so a deploy only reloads the clouds whose /content files actually changed.
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type { Bundle } from "@/lib/content/schema";

/** Files that decide what a seed writes. A change to any of them reloads every unit. */
const LOADER_FILES = [
  "prisma/schema.prisma",
  "prisma/seed.ts",
  "src/lib/content/files.ts",
  "src/lib/content/fingerprint.ts",
  "src/lib/content/mappers.ts",
  "src/lib/content/schema.ts",
  "src/lib/content/sync.ts",
];

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export const TAGS_UNIT = "tags";
export const cloudUnit = (slug: string) => `cloud:${slug}`;

/** Returns unit key → fingerprint for every unit in the bundle. */
export async function contentFingerprints(bundle: Bundle, root = process.cwd()): Promise<Map<string, string>> {
  const loader = createHash("sha256");
  for (const file of LOADER_FILES) {
    loader.update(file);
    try {
      loader.update(await fs.readFile(path.join(root, file)));
    } catch {
      loader.update("<missing>");
    }
  }
  const base = loader.digest("hex");

  // Parsed (zod-normalised) objects serialise in schema key order, so this is stable
  // across whitespace or formatting changes in the JSON files.
  const prints = new Map<string, string>();
  prints.set(TAGS_UNIT, sha256(base + JSON.stringify(bundle.tags)));
  for (const cb of bundle.clouds) prints.set(cloudUnit(cb.cloud.slug), sha256(base + JSON.stringify(cb)));
  return prints;
}
