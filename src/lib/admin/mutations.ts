// Admin write operations. Called only from server actions after the admin check.
import type { Prisma } from "@/generated/prisma/client";
import type { z } from "zod";
import type { cloudInput, conceptInput, implementationInput, integrationInput, questionInput, tagInput } from "@/lib/admin/schemas";
import {
  conceptData,
  deleteProgressFor,
  implementationData,
  questionData,
  replaceFollowUps,
  replaceImplementationChildren,
  tagConnect,
} from "@/lib/content/sync";
import { db } from "@/lib/db";

type Tx = Prisma.TransactionClient;
const TX = { timeout: 30_000, maxWait: 10_000 } as const;

/** A user-facing error (as opposed to an unexpected failure). */
export class MutationError extends Error {}

async function ensureTags(tx: Tx, slugs: string[]) {
  for (const slug of slugs) {
    await tx.tag.upsert({ where: { slug }, create: { slug, label: slug }, update: {} });
  }
}

async function cloudId(tx: Tx, slug: string): Promise<string> {
  const cloud = await tx.cloud.findUnique({ where: { slug }, select: { id: true } });
  if (!cloud) throw new MutationError(`Unknown cloud "${slug}".`);
  return cloud.id;
}

/* -------------------------------- Clouds -------------------------------- */

export async function saveCloud({ id, cloud }: z.output<typeof cloudInput>) {
  const saved = id ? await db().cloud.update({ where: { id }, data: cloud }) : await db().cloud.create({ data: cloud });
  return { id: saved.id, href: `/clouds/${saved.slug}` };
}

/* ------------------------------- Concepts ------------------------------- */

export async function saveConcept({ id, cloudSlug, concept }: z.output<typeof conceptInput>) {
  return db().$transaction(async (tx) => {
    const cid = await cloudId(tx, cloudSlug);
    await ensureTags(tx, concept.tags);
    const saved = id
      ? await tx.concept.update({ where: { id }, data: { ...conceptData(concept), cloudId: cid, tags: { set: tagConnect(concept.tags) } } })
      : await tx.concept.create({ data: { ...conceptData(concept), cloudId: cid, tags: { connect: tagConnect(concept.tags) } } });
    await replaceFollowUps(tx, { conceptId: saved.id }, concept.followUps);
    return { id: saved.id, href: `/clouds/${cloudSlug}/concepts/${saved.slug}` };
  }, TX);
}

export async function deleteConcept(id: string) {
  await db().$transaction(async (tx) => {
    await deleteProgressFor(tx, "CONCEPT", [id]);
    await tx.concept.delete({ where: { id } });
  }, TX);
}

/* ---------------------------- Implementations --------------------------- */

export async function saveImplementation({ id, cloudSlug, implementation }: z.output<typeof implementationInput>) {
  return db().$transaction(async (tx) => {
    const cid = await cloudId(tx, cloudSlug);
    await ensureTags(tx, implementation.tags);
    const data = implementationData({ ...implementation, integrations: [] });
    const saved = id
      ? await tx.implementation.update({ where: { id }, data: { ...data, cloudId: cid, tags: { set: tagConnect(implementation.tags) } } })
      : await tx.implementation.create({ data: { ...data, cloudId: cid, tags: { connect: tagConnect(implementation.tags) } } });
    await replaceImplementationChildren(tx, saved.id, { ...implementation, integrations: [] }, { integrations: false });
    return { id: saved.id, href: `/clouds/${cloudSlug}/implementations/${saved.slug}` };
  }, TX);
}

export async function deleteImplementation(id: string) {
  await db().$transaction(async (tx) => {
    await deleteProgressFor(tx, "IMPLEMENTATION", [id]);
    await tx.implementation.delete({ where: { id } });
  }, TX);
}

/* ------------------------------ Integrations ---------------------------- */

export async function saveIntegration({ id, implementationId, integration }: z.output<typeof integrationInput>) {
  return db().$transaction(async (tx) => {
    const impl = await tx.implementation.findUnique({ where: { id: implementationId }, select: { slug: true, cloud: { select: { slug: true } } } });
    if (!impl) throw new MutationError("Unknown implementation.");
    const saved = id
      ? await tx.integration.update({ where: { id }, data: { ...integration, implementationId } })
      : await tx.integration.create({
          data: { ...integration, implementationId, order: await tx.integration.count({ where: { implementationId } }) },
        });
    return { id: saved.id, href: `/clouds/${impl.cloud.slug}/implementations/${impl.slug}?tab=integrations` };
  }, TX);
}

export async function deleteIntegration(id: string) {
  await db().integration.delete({ where: { id } });
}

/* ------------------------------- Questions ------------------------------ */

export async function saveQuestion({ id, cloudSlug, question }: z.output<typeof questionInput>) {
  return db().$transaction(async (tx) => {
    const cid = await cloudId(tx, cloudSlug);
    await ensureTags(tx, question.tags);
    const implementationId = question.implementation
      ? ((await tx.implementation.findFirst({ where: { cloudId: cid, slug: question.implementation }, select: { id: true } }))?.id ?? null)
      : null;
    const conceptId = question.concept
      ? ((await tx.concept.findFirst({ where: { cloudId: cid, slug: question.concept }, select: { id: true } }))?.id ?? null)
      : null;
    if (question.implementation && !implementationId) throw new MutationError(`Unknown implementation "${question.implementation}" in this cloud.`);
    if (question.concept && !conceptId) throw new MutationError(`Unknown concept "${question.concept}" in this cloud.`);
    const data = { ...questionData(question), cloudId: cid, implementationId, conceptId };
    const saved = id
      ? await tx.interviewQuestion.update({ where: { id }, data: { ...data, tags: { set: tagConnect(question.tags) } } })
      : await tx.interviewQuestion.create({ data: { ...data, tags: { connect: tagConnect(question.tags) } } });
    await replaceFollowUps(tx, { questionId: saved.id }, question.followUps);
    return { id: saved.id, href: `/interview/${saved.slug}?cloud=${cloudSlug}` };
  }, TX);
}

export async function deleteQuestion(id: string) {
  await db().$transaction(async (tx) => {
    await deleteProgressFor(tx, "QUESTION", [id]);
    await tx.interviewQuestion.delete({ where: { id } });
  }, TX);
}

/* --------------------------------- Tags --------------------------------- */

export async function saveTag({ slug, label }: z.output<typeof tagInput>) {
  const saved = await db().tag.upsert({ where: { slug }, create: { slug, label }, update: { label } });
  return { id: saved.id, href: "/admin/tags" };
}

export async function deleteTag(id: string) {
  await db().tag.delete({ where: { id } });
}

/** Maps known Prisma/user errors to readable messages. */
export function describeError(e: unknown): string {
  if (e instanceof MutationError) return e.message;
  const code = (e as { code?: string } | null)?.code;
  if (code === "P2002") return "That slug is already used in this cloud. Choose another.";
  if (code === "P2025") return "The record no longer exists. Reload the page.";
  console.error(e);
  return "Unexpected error while saving. Check the server logs.";
}
