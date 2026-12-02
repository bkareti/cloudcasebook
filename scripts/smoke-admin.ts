/**
 * Data-layer smoke test of the admin write path (the same Zod schemas and mutations the
 * admin Server Actions call). It creates a draft implementation, an integration and a
 * question, checks they appear in the read queries and in the JSON export, then deletes them.
 * Local databases only.
 *   npm run smoke:admin
 */
import "dotenv/config";
import { implementationInput, integrationInput, questionInput } from "@/lib/admin/schemas";
import { deleteImplementation, deleteQuestion, saveImplementation, saveIntegration, saveQuestion } from "@/lib/admin/mutations";
import { newImplementation, newIntegration, newQuestion } from "@/lib/admin/defaults";
import { exportBundle } from "@/lib/content/sync";
import { db } from "@/lib/db";
import { parseQuestionFilters } from "@/lib/filters";
import { getImplementation, listQuestions } from "@/lib/queries";

const CLOUD = "service-cloud";
const IMPL_SLUG = "zz-smoke-implementation";
const Q_SLUG = "zz-smoke-q99";

function check(ok: boolean, label: string) {
  console.log(`${ok ? "✔" : "✖"} ${label}`);
  if (!ok) process.exitCode = 1;
}

async function main() {
  const url = process.env.DATABASE_URL ?? "";
  if (!/localhost|127\.0\.0\.1/.test(url)) {
    console.error("Refusing to run: DATABASE_URL is not a local database.");
    process.exit(2);
  }

  // Clean up leftovers from an interrupted run.
  const leftovers = await db().implementation.findMany({ where: { slug: IMPL_SLUG }, select: { id: true } });
  for (const l of leftovers) await deleteImplementation(l.id);
  const leftoverQs = await db().interviewQuestion.findMany({ where: { slug: Q_SLUG }, select: { id: true } });
  for (const l of leftoverQs) await deleteQuestion(l.id);

  const impl = implementationInput.parse({
    id: null,
    cloudSlug: CLOUD,
    implementation: {
      ...newImplementation(99),
      slug: IMPL_SLUG,
      title: "Smoke test implementation",
      summary: "Created by the admin smoke test.",
      industry: "Test",
      scale: "Illustrative design parameters: none (test).",
      problemStatement: "Test problem.",
      businessContext: "Test context.",
      solution: "Test solution.",
      securityAndSharing: "Test.",
      ldvAndPerformance: "Test.",
      governanceAndDevOps: "Test.",
      outcomesMetrics: "Test.",
      lessonsLearned: "Test.",
    },
  });
  const savedImpl = await saveImplementation(impl);
  check(Boolean(savedImpl.id), `implementation created (${savedImpl.href})`);

  const integration = integrationInput.parse({
    id: null,
    implementationId: savedImpl.id,
    integration: {
      ...newIntegration(),
      name: "Smoke test integration",
      sourceSystem: "Salesforce",
      targetSystem: "Test system",
      patternRationale: "The user needs the answer now.",
      protocolOrApi: "REST",
      frequencyVolume: "On demand",
      errorHandlingRetry: "Timeout and retry.",
      securityAuth: "OAuth 2.0 client credentials.",
    },
  });
  await saveIntegration(integration);

  const question = questionInput.parse({
    id: null,
    cloudSlug: CLOUD,
    question: {
      ...newQuestion(Q_SLUG, 999),
      question: "Smoke test question: does the admin write path work?",
      summary: "Created by the admin smoke test.",
      modelAnswer: "Yes, if this appears in the bank and the export.",
      keyPointsToHit: ["It appears in the read views", "It appears in the export"],
      redFlagAnswers: ["It does not appear"],
      followUps: [
        { followUp: "Where else should it appear?", answer: "In the JSON export." },
        { followUp: "Is it cleaned up?", answer: "Yes, the smoke test deletes it." },
      ],
      implementation: IMPL_SLUG,
    },
  });
  const savedQ = await saveQuestion(question);
  check(Boolean(savedQ.id), `question created (${savedQ.href})`);

  const readImpl = await getImplementation(CLOUD, IMPL_SLUG);
  check(Boolean(readImpl) && readImpl?.integrations.length === 1, "implementation visible in the read view query with its integration");
  const bank = await listQuestions(parseQuestionFilters({ q: "Smoke test question" }));
  check(bank.some((q) => q.slug === Q_SLUG), "question visible in the question bank query");
  const bundle = await exportBundle(db());
  const sc = bundle.clouds.find((c) => c.cloud.slug === CLOUD);
  check(Boolean(sc?.implementations.some((m) => m.slug === IMPL_SLUG)), "implementation present in the JSON export");
  check(Boolean(sc?.questions.some((q) => q.slug === Q_SLUG && q.implementation === IMPL_SLUG)), "question present in the JSON export, linked to the implementation");

  await deleteQuestion(savedQ.id);
  await deleteImplementation(savedImpl.id);
  const gone = !(await db().implementation.findFirst({ where: { slug: IMPL_SLUG } })) && !(await db().interviewQuestion.findFirst({ where: { slug: Q_SLUG } }));
  check(gone, "test records deleted");
  console.log(process.exitCode ? "\n✖ Admin smoke test failed" : "\n✔ Admin smoke test passed");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db().$disconnect());
