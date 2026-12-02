// Database rows → content shape. Shared by export, the import diff and the admin edit forms,
// so "what you edit" is exactly "what you export".
import type { Prisma } from "@/generated/prisma/client";
import type {
  CloudContent,
  ConceptContent,
  ImplementationContent,
  IntegrationContent,
  QuestionContent,
} from "@/lib/content/schema";

const slugsOf = (tags: { slug: string }[]) => tags.map((t) => t.slug).sort();

export const conceptInclude = {
  tags: { select: { slug: true } },
  followUps: { orderBy: { order: "asc" } },
} satisfies Prisma.ConceptInclude;

export const implementationInclude = {
  tags: { select: { slug: true } },
  dataEntities: { orderBy: { order: "asc" } },
  integrations: { orderBy: { order: "asc" } },
  decisions: { orderBy: { order: "asc" } },
  talkTrack: true,
} satisfies Prisma.ImplementationInclude;

export const questionInclude = {
  tags: { select: { slug: true } },
  followUps: { orderBy: { order: "asc" } },
  implementation: { select: { slug: true } },
  concept: { select: { slug: true } },
} satisfies Prisma.InterviewQuestionInclude;

type CloudRow = Prisma.CloudGetPayload<Prisma.CloudDefaultArgs>;
type ConceptRow = Prisma.ConceptGetPayload<{ include: typeof conceptInclude }>;
type ImplementationRow = Prisma.ImplementationGetPayload<{ include: typeof implementationInclude }>;
type IntegrationRow = Prisma.IntegrationGetPayload<Prisma.IntegrationDefaultArgs>;
type QuestionRow = Prisma.InterviewQuestionGetPayload<{ include: typeof questionInclude }>;

export function mapCloud(c: CloudRow): CloudContent {
  return {
    slug: c.slug,
    name: c.name,
    summary: c.summary,
    introduction: c.introduction,
    status: c.status,
    kind: c.kind,
    accent: c.accent,
    order: c.order,
    conceptMapMermaid: c.conceptMapMermaid,
  };
}

export function mapConcept(x: ConceptRow): ConceptContent {
  return {
    slug: x.slug,
    title: x.title,
    summary: x.summary,
    theme: x.theme,
    order: x.order,
    simpleExplanation: x.simpleExplanation,
    analogy: x.analogy,
    example: x.example,
    diagramMermaid: x.diagramMermaid,
    keyPoints: x.keyPoints,
    limitsAndGotchas: x.limitsAndGotchas,
    interviewAngle: x.interviewAngle,
    tags: slugsOf(x.tags),
    followUps: x.followUps.map((f) => ({ followUp: f.followUp, answer: f.answer })),
  };
}

export function mapIntegration(g: IntegrationRow): IntegrationContent {
  return {
    name: g.name,
    sourceSystem: g.sourceSystem,
    targetSystem: g.targetSystem,
    pattern: g.pattern,
    patternRationale: g.patternRationale,
    direction: g.direction,
    protocolOrApi: g.protocolOrApi,
    middleware: g.middleware,
    frequencyVolume: g.frequencyVolume,
    errorHandlingRetry: g.errorHandlingRetry,
    securityAuth: g.securityAuth,
  };
}

export function mapImplementation(m: ImplementationRow): ImplementationContent {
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
    tags: slugsOf(m.tags),
    dataEntities: m.dataEntities.map((e) => ({
      objectName: e.objectName,
      kind: e.kind,
      keyFields: e.keyFields,
      relationships: e.relationships,
      purpose: e.purpose,
    })),
    integrations: m.integrations.map(mapIntegration),
    decisions: m.decisions.map((d) => ({
      title: d.title,
      context: d.context,
      decision: d.decision,
      optionsConsidered: d.optionsConsidered,
      chosenOption: d.chosenOption,
      rationale: d.rationale,
      tradeoffs: d.tradeoffs,
    })),
    talkTrack: m.talkTrack
      ? {
          twoMinutePitch: m.talkTrack.twoMinutePitch,
          starStory: m.talkTrack.starStory,
          whatIdDoDifferently: m.talkTrack.whatIdDoDifferently,
        }
      : null,
  };
}

export function mapQuestion(q: QuestionRow): QuestionContent {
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
    followUps: q.followUps.map((f) => ({ followUp: f.followUp, answer: f.answer })),
    tags: slugsOf(q.tags),
    implementation: q.implementation?.slug ?? null,
    concept: q.concept?.slug ?? null,
  };
}
