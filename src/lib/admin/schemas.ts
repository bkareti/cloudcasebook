import { z } from "zod";
import {
  cloudSchema,
  conceptSchema,
  implementationSchema,
  integrationSchema,
  questionSchema,
  slugSchema,
} from "@/lib/content/schema";

/** Admin payloads wrap the content shapes (the same Zod schemas used by seed and import). */
const id = z.string().min(1).nullable();

export const cloudInput = z.object({ id, cloud: cloudSchema });
export const conceptInput = z.object({ id, cloudSlug: slugSchema, concept: conceptSchema });
/** Integrations are edited in their own form, so they are not part of the implementation payload. */
export const implementationInput = z.object({ id, cloudSlug: slugSchema, implementation: implementationSchema.omit({ integrations: true }) });
export const integrationInput = z.object({ id, implementationId: z.string().min(1), integration: integrationSchema });
export const questionInput = z.object({ id, cloudSlug: slugSchema, question: questionSchema });
export const tagInput = z.object({ slug: slugSchema, label: z.string().trim().min(1) });

export type CloudInput = z.input<typeof cloudInput>;
export type ConceptInput = z.input<typeof conceptInput>;
export type ImplementationInput = z.input<typeof implementationInput>;
export type IntegrationInput = z.input<typeof integrationInput>;
export type QuestionInput = z.input<typeof questionInput>;
export type TagInput = z.input<typeof tagInput>;

export type ActionResult = { ok: true; id: string; href: string } | { ok: false; errors: string[] };
