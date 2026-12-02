/**
 * Validates /content without a database: schema, file names, cross-references and the
 * brief's completeness rules. Also lists every [verify] marker that is still open.
 *   npm run check:content
 *   npm run check:content -- --list-verify    print every marker with its location
 */
import path from "node:path";
import { loadContentDir } from "@/lib/content/files";
import { bundleCompleteness, collectDiagrams, collectVerifyMarkers } from "@/lib/content/schema";

async function main() {
  const { bundle, errors, files } = await loadContentDir(path.resolve(process.cwd(), "content"));
  if (!bundle) {
    console.error(`✖ ${errors.length} content issue(s) in ${files} file(s):`);
    errors.forEach((e) => console.error(`  - ${e}`));
    process.exitCode = 1;
    return;
  }
  const completeness = bundleCompleteness(bundle);
  const markers = collectVerifyMarkers(bundle);

  for (const cb of bundle.clouds) {
    const types = cb.questions.reduce<Record<string, number>>((a, q) => ({ ...a, [q.type]: (a[q.type] ?? 0) + 1 }), {});
    console.log(`\n${cb.cloud.name} (${cb.cloud.slug})`);
    console.table({
      concepts: cb.concepts.length,
      implementations: cb.implementations.length,
      integrations: cb.implementations.reduce((n, m) => n + m.integrations.length, 0),
      decisions: cb.implementations.reduce((n, m) => n + m.decisions.length, 0),
      questions: cb.questions.length,
      mustPrepare: cb.questions.filter((q) => q.mustPrepare).length,
      followUps: cb.questions.reduce((n, q) => n + q.followUps.length, 0) + cb.concepts.reduce((n, c) => n + c.followUps.length, 0),
      ...Object.fromEntries(Object.entries(types).map(([k, v]) => [`type:${k}`, v])),
    });
  }
  console.log(`\nFiles: ${files} · tags: ${bundle.tags.length} · diagrams: ${collectDiagrams(bundle).length}`);
  console.log(`Open [verify] markers: ${markers.length}`);
  if (process.argv.includes("--list-verify")) markers.forEach((m) => console.log(`  ⚑ ${m.where}\n      …${m.snippet}`));

  if (completeness.length) {
    console.error(`\n✖ ${completeness.length} completeness issue(s):`);
    completeness.forEach((c) => console.error(`  - ${c}`));
    process.exitCode = 1;
  } else {
    console.log("✔ Content is valid and complete");
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
