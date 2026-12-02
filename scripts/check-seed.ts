/**
 * Verifies the seeded database: prints counts and fails if the brief's minimums aren't met.
 * Expected for every ACTIVE cloud (Salesforce Core tracks have smaller minimums, see below): ≥14 concepts, ≥5 implementations, ≥20 questions, exactly 5 must-prepare,
 * every question type present, each implementation from /content complete, each question with ≥2 follow-ups.
 */
import "dotenv/config";
import { loadContentDir } from "@/lib/content/files";
import { createPrismaClient } from "@/lib/db";

const prisma = createPrismaClient();

async function main() {
  const failures: string[] = [];
  const expect = (ok: boolean, msg: string) => {
    if (!ok) failures.push(msg);
  };

  const clouds = await prisma.cloud.findMany({ orderBy: { order: "asc" } });
  const totals = {
    clouds: clouds.length,
    concepts: await prisma.concept.count(),
    implementations: await prisma.implementation.count(),
    questions: await prisma.interviewQuestion.count(),
    integrations: await prisma.integration.count(),
    decisions: await prisma.architectureDecision.count(),
    dataEntities: await prisma.dataEntity.count(),
    talkTracks: await prisma.talkTrack.count(),
    followUps: await prisma.followUpQuestion.count(),
    tags: await prisma.tag.count(),
    studyProgress: await prisma.studyProgress.count(),
  };
  console.log("Totals");
  console.table(totals);

  expect(totals.clouds >= 1, "expected at least 1 cloud");
  expect(clouds.some((c) => c.slug === "service-cloud"), 'expected cloud "service-cloud"');

  // Implementations that come from /content must be complete; admin-created drafts are reported but not failed.
  const { bundle } = await loadContentDir("content");
  const seeded = new Set((bundle?.clouds ?? []).flatMap((cb) => cb.implementations.map((m) => `${cb.cloud.slug}/${m.slug}`)));

  // Every ACTIVE cloud with content must meet the brief's minimums.
  for (const cloud of clouds.filter((c) => c.status === "ACTIVE")) {
    const [concepts, impls, questions] = await Promise.all([
      prisma.concept.findMany({ where: { cloudId: cloud.id }, include: { _count: { select: { followUps: true } } } }),
      prisma.implementation.findMany({
        where: { cloudId: cloud.id },
        include: { talkTrack: { select: { id: true } }, _count: { select: { integrations: true, decisions: true, dataEntities: true } } },
      }),
      prisma.interviewQuestion.findMany({ where: { cloudId: cloud.id }, include: { _count: { select: { followUps: true } } } }),
    ]);
    const typeCounts = questions.reduce<Record<string, number>>((acc, q) => ({ ...acc, [q.type]: (acc[q.type] ?? 0) + 1 }), {});
    const must = questions.filter((q) => q.mustPrepare);
    const name = cloud.name;

    console.log(`\n${name}`);
    console.table({
      concepts: concepts.length,
      implementations: impls.length,
      questions: questions.length,
      mustPrepare: must.length,
      ...Object.fromEntries(Object.entries(typeCounts).map(([k, v]) => [`type:${k}`, v])),
    });
    console.log(`${name}: implementations`);
    console.table(
      impls.map((m) => ({
        slug: m.slug,
        integrations: m._count.integrations,
        decisions: m._count.decisions,
        dataEntities: m._count.dataEntities,
        talkTrack: Boolean(m.talkTrack),
      })),
    );

    if (cloud.kind === "PRODUCT") {
      // Clouds: the brief's minimums.
      expect(concepts.length >= 14, `${name}: expected ≥14 concepts, found ${concepts.length}`);
      expect(impls.length >= 5, `${name}: expected ≥5 implementations, found ${impls.length}`);
      expect(questions.length >= 20, `${name}: expected ≥20 questions, found ${questions.length}`);
      expect(must.length === 5, `${name}: expected exactly 5 must-prepare questions, found ${must.length}`);
      for (const t of ["SCENARIO", "CONCEPTUAL", "DESIGN", "TRADE_OFF", "CTA_BOARD"]) {
        expect((typeCounts[t] ?? 0) > 0, `${name}: expected at least one ${t} question`);
      }
    } else {
      // Salesforce Core tracks: smaller, topic-focused.
      expect(concepts.length >= 6, `${name}: expected ≥6 concepts, found ${concepts.length}`);
      expect(questions.length >= 10, `${name}: expected ≥10 questions, found ${questions.length}`);
      expect(must.length >= 1 && must.length <= 5, `${name}: expected 1–5 must-prepare questions, found ${must.length}`);
    }
    for (const m of impls) {
      const issues: string[] = [];
      if (m._count.integrations < 4) issues.push(`${m._count.integrations} integrations (<4)`);
      if (m._count.decisions < 3) issues.push(`${m._count.decisions} decisions (<3)`);
      if (!m.talkTrack) issues.push("no talk track");
      if (issues.length) {
        const msg = `${name}: implementation "${m.slug}": ${issues.join(", ")}`;
        if (seeded.has(`${cloud.slug}/${m.slug}`)) failures.push(msg);
        else console.warn(`⚠ draft ${msg}`);
      }
    }
    for (const q of questions) {
      expect(q._count.followUps >= 2, `${name}: question "${q.slug}": ${q._count.followUps} follow-ups (<2)`);
    }
    for (const c of concepts) {
      expect(Boolean(c.diagramMermaid), `${name}: concept "${c.slug}": missing diagram`);
    }
  }

  if (failures.length) {
    console.error(`\n✖ Seed check failed (${failures.length}):`);
    failures.forEach((f) => console.error(`  - ${f}`));
    process.exitCode = 1;
  } else {
    console.log("\n✔ Seed check passed");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
