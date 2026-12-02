/**
 * Parses every stored Mermaid diagram: the *Mermaid columns plus ```mermaid fences
 * inside Markdown fields.
 *   npm run check:diagrams              reads the database (default)
 *   npm run check:diagrams -- --files   reads /content instead (no database needed)
 * Mermaid needs a DOM even to parse, so a jsdom window is installed before importing it.
 */
import "dotenv/config";
import path from "node:path";
import { JSDOM } from "jsdom";
import { loadContentDir } from "@/lib/content/files";
import { collectDiagrams, type Bundle } from "@/lib/content/schema";
import { exportBundle } from "@/lib/content/sync";
import { createPrismaClient } from "@/lib/db";

function installDom() {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { pretendToBeVisual: true });
  const g = globalThis as Record<string, unknown>;
  g.window = dom.window;
  g.document = dom.window.document;
  for (const key of ["Element", "HTMLElement", "SVGElement", "Node", "DOMParser", "getComputedStyle"] as const) {
    if (!(key in g)) g[key] = (dom.window as unknown as Record<string, unknown>)[key];
  }
}

async function loadBundle(fromFiles: boolean): Promise<Bundle> {
  if (fromFiles) {
    const { bundle, errors } = await loadContentDir(path.resolve(process.cwd(), "content"));
    if (!bundle) throw new Error(`content is invalid:\n${errors.join("\n")}`);
    return bundle;
  }
  const prisma = createPrismaClient();
  try {
    return await exportBundle(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

async function main() {
  const fromFiles = process.argv.includes("--files");
  const bundle = await loadBundle(fromFiles);
  installDom();
  const { default: mermaid } = await import("mermaid");
  mermaid.initialize({ startOnLoad: false, securityLevel: "strict" });

  const diagrams = collectDiagrams(bundle);
  const failures: { where: string; error: string }[] = [];
  const byType = new Map<string, number>();
  for (const d of diagrams) {
    try {
      const result = await mermaid.parse(d.code);
      const type = result ? result.diagramType : "unknown";
      byType.set(type, (byType.get(type) ?? 0) + 1);
    } catch (e) {
      failures.push({ where: d.where, error: String((e as Error)?.message ?? e).split("\n").slice(0, 4).join(" ") });
    }
  }

  console.log(`Source: ${fromFiles ? "/content files" : "database"}`);
  console.log(`Diagrams found: ${diagrams.length}`);
  console.table(Object.fromEntries(byType));
  if (failures.length) {
    console.error(`✖ ${failures.length} diagram(s) failed to parse:`);
    failures.forEach((f) => console.error(`  - ${f.where}: ${f.error}`));
    process.exitCode = 1;
  } else {
    console.log(`✔ All ${diagrams.length} diagrams parse`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
