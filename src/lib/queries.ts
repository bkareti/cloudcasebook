// Read-side queries for the public pages. All functions are server-only.
import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import type { ProgressItem } from "@/lib/progress-store";
import type { QuestionFilters } from "@/lib/filters";

/* ------------------------------- Progress ------------------------------- */

// Ratings live in each visitor's browser (see lib/progress-store). Pages send item ids; the client computes readiness.
export { readinessPct } from "@/lib/readiness";

/* -------------------------------- Clouds -------------------------------- */

export async function getCloudsWithStats() {
  const clouds = await db().cloud.findMany({
    orderBy: [{ order: "asc" }, { name: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      summary: true,
      status: true,
      kind: true,
      concepts: { select: { id: true } },
      implementations: { select: { id: true } },
      questions: { select: { id: true } },
    },
  });
  return clouds.map((c) => {
    const items: ProgressItem[] = [
      ...c.concepts.map((x) => ({ type: "CONCEPT" as const, id: x.id })),
      ...c.implementations.map((x) => ({ type: "IMPLEMENTATION" as const, id: x.id })),
      ...c.questions.map((x) => ({ type: "QUESTION" as const, id: x.id })),
    ];
    return {
      slug: c.slug,
      name: c.name,
      summary: c.summary,
      status: c.status,
      kind: c.kind,
      counts: { concepts: c.concepts.length, implementations: c.implementations.length, questions: c.questions.length },
      items,
    };
  });
}

/** Cached per request: the sidebar and the mobile menu both render the navigation. */
export const getNavClouds = cache(async () =>
  db().cloud.findMany({ orderBy: [{ order: "asc" }, { name: "asc" }], select: { slug: true, name: true, status: true, kind: true } }),
);

export async function getCloudOverview(slug: string) {
  return db().cloud.findUnique({
    where: { slug },
    include: {
      concepts: { orderBy: [{ order: "asc" }, { title: "asc" }], select: { id: true, slug: true, title: true, summary: true, theme: true, order: true } },
      implementations: {
        orderBy: [{ order: "asc" }, { title: "asc" }],
        select: { id: true, slug: true, title: true, summary: true, industry: true, isComposite: true },
      },
      questions: { select: { id: true, type: true, mustPrepare: true } },
    },
  });
}

/* ------------------------------- Concepts ------------------------------- */

export async function getConcept(cloudSlug: string, slug: string) {
  const concept = await db().concept.findFirst({
    where: { slug, cloud: { slug: cloudSlug } },
    include: {
      cloud: { select: { slug: true, name: true } },
      tags: { select: { slug: true, label: true }, orderBy: { slug: "asc" } },
      followUps: { orderBy: { order: "asc" } },
    },
  });
  if (!concept) return null;
  const tagSlugs = concept.tags.map((t) => t.slug);
  const [siblings, related] = await Promise.all([
    db().concept.findMany({ where: { cloudId: concept.cloudId }, orderBy: [{ order: "asc" }, { title: "asc" }], select: { slug: true, title: true } }),
    db().interviewQuestion.findMany({
      where: {
        cloudId: concept.cloudId,
        OR: [{ conceptId: concept.id }, ...(tagSlugs.length ? [{ tags: { some: { slug: { in: tagSlugs } } } }] : [])],
      },
      orderBy: [{ mustPrepare: "desc" }, { order: "asc" }],
      take: 6,
      select: { slug: true, question: true, mustPrepare: true },
    }),
  ]);
  return { concept, siblings, related };
}

/* ---------------------------- Implementations --------------------------- */

export async function getImplementation(cloudSlug: string, slug: string) {
  return db().implementation.findFirst({
    where: { slug, cloud: { slug: cloudSlug } },
    include: {
      cloud: { select: { slug: true, name: true } },
      tags: { select: { slug: true, label: true }, orderBy: { slug: "asc" } },
      dataEntities: { orderBy: { order: "asc" } },
      integrations: { orderBy: { order: "asc" } },
      decisions: { orderBy: { order: "asc" } },
      talkTrack: true,
      questions: { orderBy: { order: "asc" }, select: { slug: true, question: true, mustPrepare: true } },
    },
  });
}

/* ------------------------------- Questions ------------------------------ */

export function questionWhere(f: QuestionFilters): Prisma.InterviewQuestionWhereInput {
  const where: Prisma.InterviewQuestionWhereInput = {};
  if (f.cloud) where.cloud = { slug: f.cloud };
  if (f.tag) where.tags = { some: { slug: f.tag } };
  if (f.types.length) where.type = { in: f.types };
  if (f.difficulties.length) where.difficulty = { in: f.difficulties };
  if (f.mustPrepare) where.mustPrepare = true;
  if (f.text) {
    where.OR = [
      { question: { contains: f.text, mode: "insensitive" } },
      { summary: { contains: f.text, mode: "insensitive" } },
    ];
  }
  return where;
}

export async function listQuestions(f: QuestionFilters) {
  return db().interviewQuestion.findMany({
    where: questionWhere(f),
    orderBy: [{ cloud: { order: "asc" } }, { order: "asc" }, { slug: "asc" }],
    select: {
      id: true,
      slug: true,
      question: true,
      summary: true,
      type: true,
      difficulty: true,
      mustPrepare: true,
      cloud: { select: { slug: true, name: true } },
      tags: { select: { slug: true } },
    },
  });
}

export const questionDetailInclude = {
  cloud: { select: { slug: true, name: true } },
  tags: { select: { slug: true, label: true } },
  followUps: { orderBy: { order: "asc" } },
  implementation: { select: { slug: true, title: true } },
  concept: { select: { slug: true, title: true } },
} satisfies Prisma.InterviewQuestionInclude;

export type QuestionDetail = Prisma.InterviewQuestionGetPayload<{ include: typeof questionDetailInclude }>;

export async function getQuestion(slug: string, cloudSlug?: string | null) {
  return db().interviewQuestion.findFirst({
    where: { slug, ...(cloudSlug ? { cloud: { slug: cloudSlug } } : {}) },
    include: questionDetailInclude,
  });
}

export async function listQuestionsForPractice(f: QuestionFilters) {
  return db().interviewQuestion.findMany({
    where: questionWhere(f),
    orderBy: [{ mustPrepare: "desc" }, { order: "asc" }],
    include: questionDetailInclude,
  });
}

export async function getFilterOptions() {
  const [clouds, tags] = await Promise.all([
    db().cloud.findMany({ orderBy: { order: "asc" }, select: { slug: true, name: true, status: true } }),
    db().tag.findMany({ where: { questions: { some: {} } }, orderBy: { label: "asc" }, select: { slug: true, label: true } }),
  ]);
  return { clouds, tags };
}

/* --------------------------------- Home --------------------------------- */

export async function getHomeLists() {
  const [must, concepts] = await Promise.all([
    db().interviewQuestion.findMany({
      where: { mustPrepare: true, cloud: { status: "ACTIVE" } },
      orderBy: [{ cloud: { order: "asc" } }, { order: "asc" }],
      select: { id: true, slug: true, question: true, cloud: { select: { name: true } } },
    }),
    db().concept.findMany({
      where: { cloud: { status: "ACTIVE" } },
      select: { id: true, slug: true, title: true, cloud: { select: { slug: true } } },
    }),
  ]);
  return { must, concepts: concepts.map((c) => ({ id: c.id, slug: c.slug, title: c.title, cloudSlug: c.cloud.slug })) };
}
