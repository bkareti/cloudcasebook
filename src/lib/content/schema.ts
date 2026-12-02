import { z } from "zod";
import {
  CLOUD_KINDS,
  CLOUD_STATUSES,
  DIFFICULTIES,
  DIRECTIONS,
  ENTITY_KINDS,
  INTEGRATION_PATTERNS,
  QUESTION_TYPES,
} from "@/lib/enums";

/**
 * One source of truth for content shape. Used by the seed loader, admin
 * actions, export/import and the check scripts. Objects are strict so a typo
 * in a content file fails validation instead of being silently dropped.
 */

export const slugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message: "Use lowercase-kebab-case (a-z, 0-9, hyphens)" });

const text = z.string().trim().min(1, { message: "Required" });
const optionalText = z.string().trim().default("");
const lines = z.array(text);

export const followUpSchema = z.strictObject({
  followUp: text,
  answer: text,
});

export const tagSchema = z.strictObject({
  slug: slugSchema,
  label: text,
});

export const cloudSchema = z.strictObject({
  slug: slugSchema,
  name: text,
  summary: text,
  introduction: z.string().trim().default(""),
  status: z.enum(CLOUD_STATUSES).default("ACTIVE"),
  kind: z.enum(CLOUD_KINDS).default("PRODUCT"),
  accent: z.string().trim().default("indigo"),
  order: z.number().int().default(0),
  conceptMapMermaid: z.string().trim().nullable().default(null),
});

export const conceptSchema = z.strictObject({
  slug: slugSchema,
  title: text,
  summary: text,
  theme: optionalText,
  order: z.number().int().default(0),
  simpleExplanation: text,
  analogy: text,
  example: text,
  diagramMermaid: z.string().trim().nullable().default(null),
  keyPoints: lines.min(1, { message: "Add at least one key point" }),
  limitsAndGotchas: text,
  interviewAngle: text,
  tags: z.array(slugSchema).default([]),
  followUps: z.array(followUpSchema).default([]),
});

export const dataEntitySchema = z.strictObject({
  objectName: text,
  kind: z.enum(ENTITY_KINDS),
  keyFields: lines.default([]),
  relationships: text,
  purpose: text,
});

export const integrationSchema = z.strictObject({
  name: text,
  sourceSystem: text,
  targetSystem: text,
  pattern: z.enum(INTEGRATION_PATTERNS),
  patternRationale: text,
  direction: z.enum(DIRECTIONS),
  protocolOrApi: text,
  middleware: z.string().trim().nullable().default(null),
  frequencyVolume: text,
  errorHandlingRetry: text,
  securityAuth: text,
});

export const decisionSchema = z
  .strictObject({
    title: text,
    context: text,
    decision: text,
    optionsConsidered: lines.min(2, { message: "List at least two options" }),
    chosenOption: text,
    rationale: text,
    tradeoffs: text,
  })
  .refine((d) => d.optionsConsidered.includes(d.chosenOption), {
    message: "chosenOption must exactly match one of optionsConsidered",
    path: ["chosenOption"],
  });

export const talkTrackSchema = z.strictObject({
  twoMinutePitch: text,
  starStory: text,
  whatIdDoDifferently: text,
});

export const implementationSchema = z.strictObject({
  slug: slugSchema,
  title: text,
  summary: text,
  industry: text,
  scale: text,
  isComposite: z.boolean().default(true),
  order: z.number().int().default(0),
  problemStatement: text,
  businessContext: text,
  solution: text,
  landscapeDiagramMermaid: text,
  dataModelDiagramMermaid: text,
  securityAndSharing: text,
  ldvAndPerformance: text,
  governanceAndDevOps: text,
  outcomesMetrics: text,
  lessonsLearned: text,
  tags: z.array(slugSchema).default([]),
  dataEntities: z.array(dataEntitySchema).default([]),
  integrations: z.array(integrationSchema).default([]),
  decisions: z.array(decisionSchema).default([]),
  talkTrack: talkTrackSchema.nullable().default(null),
});

export const questionSchema = z.strictObject({
  slug: slugSchema,
  type: z.enum(QUESTION_TYPES),
  difficulty: z.enum(DIFFICULTIES),
  mustPrepare: z.boolean().default(false),
  order: z.number().int().default(0),
  question: text,
  summary: optionalText,
  modelAnswer: text,
  keyPointsToHit: lines.min(1, { message: "Add at least one key point" }),
  redFlagAnswers: lines.min(1, { message: "Add at least one red-flag answer" }),
  followUps: z.array(followUpSchema).min(2, { message: "Add at least two follow-ups" }),
  tags: z.array(slugSchema).default([]),
  implementation: slugSchema.nullable().default(null),
  concept: slugSchema.nullable().default(null),
});

export const cloudBundleSchema = z.strictObject({
  cloud: cloudSchema,
  concepts: z.array(conceptSchema).default([]),
  implementations: z.array(implementationSchema).default([]),
  questions: z.array(questionSchema).default([]),
});

export const BUNDLE_VERSION = 1;

export const bundleSchema = z.strictObject({
  version: z.literal(BUNDLE_VERSION),
  exportedAt: z.string().optional(),
  tags: z.array(tagSchema).default([]),
  clouds: z.array(cloudBundleSchema),
});

export type TagContent = z.output<typeof tagSchema>;
export type CloudContent = z.output<typeof cloudSchema>;
export type ConceptContent = z.output<typeof conceptSchema>;
export type DataEntityContent = z.output<typeof dataEntitySchema>;
export type IntegrationContent = z.output<typeof integrationSchema>;
export type DecisionContent = z.output<typeof decisionSchema>;
export type TalkTrackContent = z.output<typeof talkTrackSchema>;
export type ImplementationContent = z.output<typeof implementationSchema>;
export type QuestionContent = z.output<typeof questionSchema>;
export type CloudBundle = z.output<typeof cloudBundleSchema>;
export type Bundle = z.output<typeof bundleSchema>;

/** Readable one-line-per-issue rendering of a Zod error. */
export function formatIssues(error: z.ZodError, prefix = ""): string[] {
  return error.issues.map((i) => {
    const path = i.path.length ? i.path.join(".") : "(root)";
    return `${prefix}${path}: ${i.message}`;
  });
}

/**
 * Editorial completeness rules from the brief. Structural validation allows
 * drafts (so the admin can save work in progress). These rules are enforced
 * for the content committed in /content by scripts/check-content.ts and are
 * shown as warnings in the admin UI.
 */
export function implementationCompleteness(impl: ImplementationContent): string[] {
  const issues: string[] = [];
  if (impl.integrations.length < 4) issues.push(`needs ≥ 4 integrations (has ${impl.integrations.length})`);
  if (impl.decisions.length < 3) issues.push(`needs ≥ 3 architecture decisions (has ${impl.decisions.length})`);
  if (!impl.talkTrack) issues.push("needs an interview talk track");
  if (impl.dataEntities.length < 1) issues.push("needs at least one data entity");
  return issues;
}

export function bundleCompleteness(bundle: Bundle): string[] {
  const issues: string[] = [];
  for (const cb of bundle.clouds) {
    for (const impl of cb.implementations) {
      for (const i of implementationCompleteness(impl)) issues.push(`${cb.cloud.slug}/impl.${impl.slug}: ${i}`);
    }
  }
  return issues;
}

/** Cross-reference rules: unique slugs, known tags, known question links. */
export function bundleReferenceIssues(bundle: Bundle): string[] {
  const issues: string[] = [];
  const tagSlugs = new Set(bundle.tags.map((t) => t.slug));
  const dup = (label: string, slugs: string[]) => {
    const seen = new Set<string>();
    for (const s of slugs) {
      if (seen.has(s)) issues.push(`${label}: duplicate slug "${s}"`);
      seen.add(s);
    }
  };
  dup("tags", bundle.tags.map((t) => t.slug));
  dup("clouds", bundle.clouds.map((c) => c.cloud.slug));
  for (const cb of bundle.clouds) {
    const c = cb.cloud.slug;
    dup(`${c}/concepts`, cb.concepts.map((x) => x.slug));
    dup(`${c}/implementations`, cb.implementations.map((x) => x.slug));
    dup(`${c}/questions`, cb.questions.map((x) => x.slug));
    const concepts = new Set(cb.concepts.map((x) => x.slug));
    const impls = new Set(cb.implementations.map((x) => x.slug));
    const checkTags = (where: string, tags: string[]) =>
      tags.filter((t) => !tagSlugs.has(t)).forEach((t) => issues.push(`${where}: unknown tag "${t}" (add it to tags.json)`));
    cb.concepts.forEach((x) => checkTags(`${c}/concept.${x.slug}`, x.tags));
    cb.implementations.forEach((x) => checkTags(`${c}/impl.${x.slug}`, x.tags));
    cb.questions.forEach((q) => {
      checkTags(`${c}/question.${q.slug}`, q.tags);
      if (q.implementation && !impls.has(q.implementation))
        issues.push(`${c}/question.${q.slug}: unknown implementation "${q.implementation}"`);
      if (q.concept && !concepts.has(q.concept)) issues.push(`${c}/question.${q.slug}: unknown concept "${q.concept}"`);
    });
  }
  return issues;
}

/** Every Mermaid source stored in a bundle, with a readable location label. */
export function collectDiagrams(bundle: Bundle): { where: string; code: string }[] {
  const out: { where: string; code: string }[] = [];
  const fences = (where: string, value: unknown) => {
    if (typeof value !== "string") return;
    for (const m of value.matchAll(/```mermaid\s*\n([\s\S]*?)```/g)) out.push({ where: `${where} (inline)`, code: m[1] ?? "" });
  };
  const scan = (where: string, obj: Record<string, unknown>) => Object.entries(obj).forEach(([k, v]) => fences(`${where}.${k}`, v));
  for (const cb of bundle.clouds) {
    const c = cb.cloud.slug;
    if (cb.cloud.conceptMapMermaid) out.push({ where: `${c}/cloud.conceptMap`, code: cb.cloud.conceptMapMermaid });
    fences(`${c}/cloud.introduction`, cb.cloud.introduction);
    for (const x of cb.concepts) {
      if (x.diagramMermaid) out.push({ where: `${c}/concept.${x.slug}.diagram`, code: x.diagramMermaid });
      scan(`${c}/concept.${x.slug}`, x);
      x.followUps.forEach((f, i) => fences(`${c}/concept.${x.slug}.followUps[${i}]`, f.answer));
    }
    for (const x of cb.implementations) {
      out.push({ where: `${c}/impl.${x.slug}.landscape`, code: x.landscapeDiagramMermaid });
      out.push({ where: `${c}/impl.${x.slug}.dataModel`, code: x.dataModelDiagramMermaid });
      scan(`${c}/impl.${x.slug}`, x);
      if (x.talkTrack) scan(`${c}/impl.${x.slug}.talkTrack`, x.talkTrack);
      x.integrations.forEach((g, i) => scan(`${c}/impl.${x.slug}.integrations[${i}]`, g));
      x.decisions.forEach((d, i) => scan(`${c}/impl.${x.slug}.decisions[${i}]`, d));
    }
    for (const q of cb.questions) {
      scan(`${c}/question.${q.slug}`, q);
      q.followUps.forEach((f, i) => fences(`${c}/question.${q.slug}.followUps[${i}]`, f.answer));
    }
  }
  return out;
}

/** Every [verify …] marker in a bundle, with location and surrounding text. */
export function collectVerifyMarkers(bundle: Bundle): { where: string; snippet: string }[] {
  const out: { where: string; snippet: string }[] = [];
  const walk = (where: string, value: unknown) => {
    if (typeof value === "string") {
      for (const m of value.matchAll(/\[verify[^\]]*\]/g)) {
        const start = Math.max(0, (m.index ?? 0) - 70);
        out.push({ where, snippet: value.slice(start, (m.index ?? 0) + m[0].length).replace(/\s+/g, " ").trim() });
      }
    } else if (Array.isArray(value)) value.forEach((v, i) => walk(`${where}[${i}]`, v));
    else if (value && typeof value === "object") Object.entries(value).forEach(([k, v]) => walk(`${where}.${k}`, v));
  };
  for (const cb of bundle.clouds) walk(cb.cloud.slug, cb);
  return out;
}
