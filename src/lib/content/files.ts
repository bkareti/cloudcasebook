// Node-only helpers for the /content folder (seed loader, check scripts, content:pull).
import { promises as fs } from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  BUNDLE_VERSION,
  bundleReferenceIssues,
  bundleSchema,
  cloudSchema,
  conceptSchema,
  formatIssues,
  implementationSchema,
  questionSchema,
  tagSchema,
  type Bundle,
  type CloudBundle,
  type CloudContent,
} from "@/lib/content/schema";

/*
 * Layout (one file per entity keeps Git diffs small):
 *   content/tags.json                       { "tags": [ { slug, label } ] }
 *   content/<cloud>/cloud.json              Cloud
 *   content/<cloud>/concept.<slug>.json     Concept
 *   content/<cloud>/impl.<slug>.json        Implementation (with children)
 *   content/<cloud>/question.<slug>.json    InterviewQuestion (with follow-ups)
 */

const tagsFileSchema = z.strictObject({ tags: z.array(tagSchema) });

async function readJson(file: string): Promise<unknown> {
  const raw = await fs.readFile(file, "utf8");
  try {
    return JSON.parse(raw);
  } catch (e) {
    throw new Error(`${file}: invalid JSON (${(e as Error).message})`);
  }
}

export interface LoadResult {
  bundle: Bundle | null;
  errors: string[];
  files: number;
}

export async function loadContentDir(dir: string): Promise<LoadResult> {
  const errors: string[] = [];
  let files = 0;
  const rel = (f: string) => path.relative(process.cwd(), f);

  let tags: Bundle["tags"] = [];
  const tagsFile = path.join(dir, "tags.json");
  try {
    const parsed = tagsFileSchema.safeParse(await readJson(tagsFile));
    files++;
    if (parsed.success) tags = parsed.data.tags;
    else errors.push(...formatIssues(parsed.error, `${rel(tagsFile)}: `));
  } catch (e) {
    errors.push(`${rel(tagsFile)}: ${(e as Error).message}`);
  }

  const clouds: CloudBundle[] = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries.filter((e) => e.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
    const cloudDir = path.join(dir, entry.name);
    const names = (await fs.readdir(cloudDir)).filter((n) => n.endsWith(".json")).sort();
    let cloud: CloudContent | null = null;
    const cb: Omit<CloudBundle, "cloud"> = { concepts: [], implementations: [], questions: [] };

    for (const name of names) {
      const file = path.join(cloudDir, name);
      files++;
      let raw: unknown;
      try {
        raw = await readJson(file);
      } catch (e) {
        errors.push((e as Error).message);
        continue;
      }
      const expectSlug = (slug: string, prefix: string) => {
        if (name !== `${prefix}.${slug}.json`) errors.push(`${rel(file)}: file name must be ${prefix}.${slug}.json`);
      };
      if (name === "cloud.json") {
        const p = cloudSchema.safeParse(raw);
        if (!p.success) errors.push(...formatIssues(p.error, `${rel(file)}: `));
        else {
          cloud = p.data;
          if (p.data.slug !== entry.name) errors.push(`${rel(file)}: slug "${p.data.slug}" must match folder "${entry.name}"`);
        }
      } else if (name.startsWith("concept.")) {
        const p = conceptSchema.safeParse(raw);
        if (!p.success) errors.push(...formatIssues(p.error, `${rel(file)}: `));
        else {
          expectSlug(p.data.slug, "concept");
          cb.concepts.push(p.data);
        }
      } else if (name.startsWith("impl.")) {
        const p = implementationSchema.safeParse(raw);
        if (!p.success) errors.push(...formatIssues(p.error, `${rel(file)}: `));
        else {
          expectSlug(p.data.slug, "impl");
          cb.implementations.push(p.data);
        }
      } else if (name.startsWith("question.")) {
        const p = questionSchema.safeParse(raw);
        if (!p.success) errors.push(...formatIssues(p.error, `${rel(file)}: `));
        else {
          expectSlug(p.data.slug, "question");
          cb.questions.push(p.data);
        }
      } else {
        errors.push(`${rel(file)}: unrecognised file name (expected cloud.json, concept.*, impl.*, question.*)`);
      }
    }
    if (!cloud) {
      errors.push(`${rel(cloudDir)}: missing or invalid cloud.json`);
      continue;
    }
    const byOrder = <T extends { order: number; slug: string }>(a: T, b: T) => a.order - b.order || a.slug.localeCompare(b.slug);
    cb.concepts.sort(byOrder);
    cb.implementations.sort(byOrder);
    cb.questions.sort(byOrder);
    clouds.push({ cloud, ...cb });
  }

  const assembled = bundleSchema.safeParse({ version: BUNDLE_VERSION, tags, clouds });
  if (!assembled.success) {
    errors.push(...formatIssues(assembled.error, "bundle: "));
    return { bundle: null, errors, files };
  }
  errors.push(...bundleReferenceIssues(assembled.data));
  return { bundle: errors.length ? null : assembled.data, errors, files };
}

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** Writes a bundle as /content files. Never deletes; reports files that are no longer in the bundle. */
export async function writeContentDir(bundle: Bundle, dir: string): Promise<{ written: string[]; orphaned: string[] }> {
  const written: string[] = [];
  const orphaned: string[] = [];
  await fs.mkdir(dir, { recursive: true });
  const write = async (file: string, value: unknown) => {
    await fs.writeFile(file, json(value), "utf8");
    written.push(path.relative(process.cwd(), file));
  };
  // Merge tags rather than replace them: a bundle for one cloud must not drop tags other clouds use.
  const tagsFile = path.join(dir, "tags.json");
  const existing = await fs
    .readFile(tagsFile, "utf8")
    .then((raw) => (JSON.parse(raw) as { tags?: { slug: string; label: string }[] }).tags ?? [])
    .catch(() => []);
  const merged = new Map(existing.map((t) => [t.slug, t] as const));
  for (const t of bundle.tags) merged.set(t.slug, t);
  await write(tagsFile, { tags: [...merged.values()] });
  for (const cb of bundle.clouds) {
    const cloudDir = path.join(dir, cb.cloud.slug);
    await fs.mkdir(cloudDir, { recursive: true });
    const expected = new Set<string>(["cloud.json"]);
    await write(path.join(cloudDir, "cloud.json"), cb.cloud);
    for (const x of cb.concepts) {
      expected.add(`concept.${x.slug}.json`);
      await write(path.join(cloudDir, `concept.${x.slug}.json`), x);
    }
    for (const x of cb.implementations) {
      expected.add(`impl.${x.slug}.json`);
      await write(path.join(cloudDir, `impl.${x.slug}.json`), x);
    }
    for (const x of cb.questions) {
      expected.add(`question.${x.slug}.json`);
      await write(path.join(cloudDir, `question.${x.slug}.json`), x);
    }
    for (const n of await fs.readdir(cloudDir)) {
      if (n.endsWith(".json") && !expected.has(n)) orphaned.push(path.relative(process.cwd(), path.join(cloudDir, n)));
    }
  }
  return { written, orphaned };
}
