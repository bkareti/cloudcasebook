// Moves content between the Bundle shape (files, export/import) and the database.
// Shared by prisma/seed.ts, the admin import route and the export route.
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import {
  conceptInclude,
  implementationInclude,
  mapCloud,
  mapConcept,
  mapImplementation,
  mapQuestion,
  questionInclude,
} from "@/lib/content/mappers";
import {
  BUNDLE_VERSION,
  type Bundle,
  type CloudBundle,
  type ConceptContent,
  type ImplementationContent,
  type QuestionContent,
} from "@/lib/content/schema";

type Tx = Prisma.TransactionClient;

const TX_OPTIONS = { timeout: 120_000, maxWait: 20_000 } as const;

export interface ApplyStats {
  tags: { created: number; updated: number };
  clouds: { created: number; updated: number };
  concepts: { created: number; updated: number; pruned: number };
  implementations: { created: number; updated: number; pruned: number };
  questions: { created: number; updated: number; pruned: number };
}

const emptyStats = (): ApplyStats => ({
  tags: { created: 0, updated: 0 },
  clouds: { created: 0, updated: 0 },
  concepts: { created: 0, updated: 0, pruned: 0 },
  implementations: { created: 0, updated: 0, pruned: 0 },
  questions: { created: 0, updated: 0, pruned: 0 },
});

export const tagConnect = (slugs: string[]) => slugs.map((slug) => ({ slug }));

export function conceptData(c: ConceptContent) {
  return {
    slug: c.slug,
    title: c.title,
    summary: c.summary,
    theme: c.theme,
    order: c.order,
    simpleExplanation: c.simpleExplanation,
    analogy: c.analogy,
    example: c.example,
    diagramMermaid: c.diagramMermaid,
    keyPoints: c.keyPoints,
    limitsAndGotchas: c.limitsAndGotchas,
    interviewAngle: c.interviewAngle,
  };
}

export function implementationData(m: ImplementationContent) {
  return {
    slug: m.slug,
    title: m.title,
    summary: m.summary,
    industry: m.industry,
    scale: m.scale,
    isComposite: m.isComposite,
    order: m.order,
    problemStatement: m.problemStatement,
    businessContext: m.businessContext,
    solution: m.solution,
    landscapeDiagramMermaid: m.landscapeDiagramMermaid,
    dataModelDiagramMermaid: m.dataModelDiagramMermaid,
    securityAndSharing: m.securityAndSharing,
    ldvAndPerformance: m.ldvAndPerformance,
    governanceAndDevOps: m.governanceAndDevOps,
    outcomesMetrics: m.outcomesMetrics,
    lessonsLearned: m.lessonsLearned,
  };
}

export function questionData(q: QuestionContent) {
  return {
    slug: q.slug,
    type: q.type,
    difficulty: q.difficulty,
    mustPrepare: q.mustPrepare,
    order: q.order,
    question: q.question,
    summary: q.summary,
    modelAnswer: q.modelAnswer,
    keyPointsToHit: q.keyPointsToHit,
    redFlagAnswers: q.redFlagAnswers,
  };
}

/** Replaces an implementation's child rows (entities, integrations, decisions, talk track). */
export async function replaceImplementationChildren(
  tx: Tx,
  implementationId: string,
  m: Pick<ImplementationContent, "dataEntities" | "integrations" | "decisions" | "talkTrack">,
  opts: { integrations: boolean } = { integrations: true },
): Promise<void> {
  await tx.dataEntity.deleteMany({ where: { implementationId } });
  await tx.architectureDecision.deleteMany({ where: { implementationId } });
  if (m.dataEntities.length) {
    await tx.dataEntity.createMany({ data: m.dataEntities.map((e, order) => ({ ...e, implementationId, order })) });
  }
  if (m.decisions.length) {
    await tx.architectureDecision.createMany({ data: m.decisions.map((d, order) => ({ ...d, implementationId, order })) });
  }
  if (opts.integrations) {
    await tx.integration.deleteMany({ where: { implementationId } });
    if (m.integrations.length) {
      await tx.integration.createMany({ data: m.integrations.map((g, order) => ({ ...g, implementationId, order })) });
    }
  }
  if (m.talkTrack) {
    await tx.talkTrack.upsert({
      where: { implementationId },
      create: { implementationId, ...m.talkTrack },
      update: m.talkTrack,
    });
  } else {
    await tx.talkTrack.deleteMany({ where: { implementationId } });
  }
}

export async function replaceFollowUps(
  tx: Tx,
  parent: { questionId: string } | { conceptId: string },
  followUps: { followUp: string; answer: string }[],
): Promise<void> {
  await tx.followUpQuestion.deleteMany({ where: parent });
  if (followUps.length) {
    await tx.followUpQuestion.createMany({ data: followUps.map((f, order) => ({ ...parent, ...f, order })) });
  }
}

/** Removes StudyProgress rows that point at deleted entities (no FK by design). */
export async function deleteProgressFor(tx: Tx, entityType: "CONCEPT" | "IMPLEMENTATION" | "QUESTION", ids: string[]): Promise<void> {
  if (ids.length) await tx.studyProgress.deleteMany({ where: { entityType, entityId: { in: ids } } });
}

async function applyCloud(tx: Tx, cb: CloudBundle, prune: boolean, stats: ApplyStats): Promise<void> {
  const { cloud } = cb;
  const existingCloud = await tx.cloud.findUnique({ where: { slug: cloud.slug }, select: { id: true } });
  const savedCloud = await tx.cloud.upsert({
    where: { slug: cloud.slug },
    create: cloud,
    update: cloud,
  });
  stats.clouds[existingCloud ? "updated" : "created"]++;
  const cloudId = savedCloud.id;

  // Concepts
  const existingConcepts = await tx.concept.findMany({ where: { cloudId }, select: { id: true, slug: true } });
  const conceptIds = new Map<string, string>();
  for (const c of cb.concepts) {
    const before = existingConcepts.find((x) => x.slug === c.slug);
    const saved = await tx.concept.upsert({
      where: { cloudId_slug: { cloudId, slug: c.slug } },
      create: { ...conceptData(c), cloudId, tags: { connect: tagConnect(c.tags) } },
      update: { ...conceptData(c), tags: { set: tagConnect(c.tags) } },
      select: { id: true },
    });
    conceptIds.set(c.slug, saved.id);
    await replaceFollowUps(tx, { conceptId: saved.id }, c.followUps);
    stats.concepts[before ? "updated" : "created"]++;
  }

  // Implementations
  const existingImpls = await tx.implementation.findMany({ where: { cloudId }, select: { id: true, slug: true } });
  const implIds = new Map<string, string>();
  for (const m of cb.implementations) {
    const before = existingImpls.find((x) => x.slug === m.slug);
    const saved = await tx.implementation.upsert({
      where: { cloudId_slug: { cloudId, slug: m.slug } },
      create: { ...implementationData(m), cloudId, tags: { connect: tagConnect(m.tags) } },
      update: { ...implementationData(m), tags: { set: tagConnect(m.tags) } },
      select: { id: true },
    });
    implIds.set(m.slug, saved.id);
    await replaceImplementationChildren(tx, saved.id, m);
    stats.implementations[before ? "updated" : "created"]++;
  }

  // Questions (resolve implementation/concept links by slug, falling back to existing rows)
  const allConcepts = await tx.concept.findMany({ where: { cloudId }, select: { id: true, slug: true } });
  const allImpls = await tx.implementation.findMany({ where: { cloudId }, select: { id: true, slug: true } });
  const conceptBySlug = new Map(allConcepts.map((x) => [x.slug, x.id]));
  const implBySlug = new Map(allImpls.map((x) => [x.slug, x.id]));
  const existingQuestions = await tx.interviewQuestion.findMany({ where: { cloudId }, select: { id: true, slug: true } });
  for (const q of cb.questions) {
    const before = existingQuestions.find((x) => x.slug === q.slug);
    const links = {
      implementationId: q.implementation ? (implBySlug.get(q.implementation) ?? null) : null,
      conceptId: q.concept ? (conceptBySlug.get(q.concept) ?? null) : null,
    };
    const saved = await tx.interviewQuestion.upsert({
      where: { cloudId_slug: { cloudId, slug: q.slug } },
      create: { ...questionData(q), ...links, cloudId, tags: { connect: tagConnect(q.tags) } },
      update: { ...questionData(q), ...links, tags: { set: tagConnect(q.tags) } },
      select: { id: true },
    });
    await replaceFollowUps(tx, { questionId: saved.id }, q.followUps);
    stats.questions[before ? "updated" : "created"]++;
  }

  if (prune) {
    const keepConcepts = new Set(cb.concepts.map((c) => c.slug));
    const keepImpls = new Set(cb.implementations.map((m) => m.slug));
    const keepQuestions = new Set(cb.questions.map((q) => q.slug));
    const goneConcepts = existingConcepts.filter((x) => !keepConcepts.has(x.slug)).map((x) => x.id);
    const goneImpls = existingImpls.filter((x) => !keepImpls.has(x.slug)).map((x) => x.id);
    const goneQuestions = existingQuestions.filter((x) => !keepQuestions.has(x.slug)).map((x) => x.id);
    await tx.interviewQuestion.deleteMany({ where: { id: { in: goneQuestions } } });
    await tx.implementation.deleteMany({ where: { id: { in: goneImpls } } });
    await tx.concept.deleteMany({ where: { id: { in: goneConcepts } } });
    await deleteProgressFor(tx, "QUESTION", goneQuestions);
    await deleteProgressFor(tx, "IMPLEMENTATION", goneImpls);
    await deleteProgressFor(tx, "CONCEPT", goneConcepts);
    stats.questions.pruned += goneQuestions.length;
    stats.implementations.pruned += goneImpls.length;
    stats.concepts.pruned += goneConcepts.length;
  }
}

/**
 * Upserts a validated bundle by slug. Idempotent: running it twice changes nothing.
 * StudyProgress is never touched, except for rows of entities removed with `prune`.
 */
export async function applyBundle(prisma: PrismaClient, bundle: Bundle, opts: { prune?: boolean } = {}): Promise<ApplyStats> {
  const stats = emptyStats();
  await prisma.$transaction(async (tx) => {
    for (const t of bundle.tags) {
      const before = await tx.tag.findUnique({ where: { slug: t.slug }, select: { id: true } });
      await tx.tag.upsert({ where: { slug: t.slug }, create: t, update: { label: t.label } });
      stats.tags[before ? "updated" : "created"]++;
    }
  }, TX_OPTIONS);
  for (const cb of bundle.clouds) {
    await prisma.$transaction((tx) => applyCloud(tx, cb, opts.prune ?? false, stats), TX_OPTIONS);
  }
  return stats;
}

/* ----------------------------- Export ----------------------------- */

/** Reads the database into the Bundle shape: the same shape as /content files. */
export async function exportBundle(prisma: PrismaClient, opts: { cloudSlug?: string } = {}): Promise<Bundle> {
  const [tags, clouds] = await Promise.all([
    prisma.tag.findMany({ orderBy: { slug: "asc" } }),
    prisma.cloud.findMany({
      where: opts.cloudSlug ? { slug: opts.cloudSlug } : undefined,
      orderBy: [{ order: "asc" }, { slug: "asc" }],
      include: {
        concepts: { orderBy: [{ order: "asc" }, { slug: "asc" }], include: conceptInclude },
        implementations: { orderBy: [{ order: "asc" }, { slug: "asc" }], include: implementationInclude },
        questions: { orderBy: [{ order: "asc" }, { slug: "asc" }], include: questionInclude },
      },
    }),
  ]);

  return {
    version: BUNDLE_VERSION,
    exportedAt: new Date().toISOString(),
    tags: tags.map((t) => ({ slug: t.slug, label: t.label })),
    clouds: clouds.map((c) => ({
      cloud: mapCloud(c),
      concepts: c.concepts.map(mapConcept),
      implementations: c.implementations.map(mapImplementation),
      questions: c.questions.map(mapQuestion),
    })),
  };
}

/* ----------------------------- Import diff ----------------------------- */

export type DiffStatus = "new" | "changed" | "unchanged";
export interface EntityDiff {
  kind: "cloud" | "concept" | "implementation" | "question" | "tag";
  cloud: string | null;
  slug: string;
  status: DiffStatus;
}

/** Deterministic JSON for comparison (sorted keys). */
function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value as Record<string, unknown>)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stable((value as Record<string, unknown>)[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

/** Dry-run: compares an incoming bundle with the current database, by slug. */
export async function diffBundle(prisma: PrismaClient, incoming: Bundle): Promise<EntityDiff[]> {
  const current = await exportBundle(prisma);
  const out: EntityDiff[] = [];
  const status = (cur: unknown, next: unknown): DiffStatus => (cur === undefined ? "new" : stable(cur) === stable(next) ? "unchanged" : "changed");
  const curTags = new Map(current.tags.map((t) => [t.slug, t]));
  incoming.tags.forEach((t) => out.push({ kind: "tag", cloud: null, slug: t.slug, status: status(curTags.get(t.slug), t) }));
  for (const cb of incoming.clouds) {
    const cur = current.clouds.find((c) => c.cloud.slug === cb.cloud.slug);
    out.push({ kind: "cloud", cloud: cb.cloud.slug, slug: cb.cloud.slug, status: status(cur?.cloud, cb.cloud) });
    const by = <T extends { slug: string }>(arr: T[] | undefined) => new Map((arr ?? []).map((x) => [x.slug, x]));
    const cc = by(cur?.concepts);
    const ci = by(cur?.implementations);
    const cq = by(cur?.questions);
    cb.concepts.forEach((x) => out.push({ kind: "concept", cloud: cb.cloud.slug, slug: x.slug, status: status(cc.get(x.slug), x) }));
    cb.implementations.forEach((x) =>
      out.push({ kind: "implementation", cloud: cb.cloud.slug, slug: x.slug, status: status(ci.get(x.slug), x) }),
    );
    cb.questions.forEach((x) => out.push({ kind: "question", cloud: cb.cloud.slug, slug: x.slug, status: status(cq.get(x.slug), x) }));
  }
  return out;
}
