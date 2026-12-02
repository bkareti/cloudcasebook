"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { z } from "zod";
import {
  cloudInput,
  conceptInput,
  implementationInput,
  integrationInput,
  questionInput,
  tagInput,
  type ActionResult,
} from "@/lib/admin/schemas";
import * as m from "@/lib/admin/mutations";
import { ADMIN_COOKIE, checkPassword, createSessionToken, sessionCookieOptions } from "@/lib/auth";
import { formatIssues } from "@/lib/content/schema";
import { assertAdmin, UnauthorizedError } from "@/lib/session";

/* --------------------------------- Auth --------------------------------- */

const safeNext = (next: string) => (next.startsWith("/") && !next.startsWith("//") ? next : "/admin");

export async function login(_prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const password = String(formData.get("password") ?? "");
  const next = safeNext(String(formData.get("next") ?? "/admin"));
  if (!process.env.ADMIN_PASSWORD || !process.env.ADMIN_SESSION_SECRET) {
    return { error: "Admin access is not configured: set ADMIN_PASSWORD and ADMIN_SESSION_SECRET." };
  }
  if (!checkPassword(password)) {
    await new Promise((r) => setTimeout(r, 500)); // slow down guessing
    return { error: "Incorrect password." };
  }
  (await cookies()).set(ADMIN_COOKIE, createSessionToken(), sessionCookieOptions);
  redirect(next);
}

export async function logout(): Promise<void> {
  (await cookies()).delete(ADMIN_COOKIE);
  redirect("/");
}

/* ----------------------------- Save helpers ----------------------------- */

async function run<S extends z.ZodType>(
  schema: S,
  payload: unknown,
  save: (data: z.output<S>) => Promise<{ id: string; href: string }>,
): Promise<ActionResult> {
  try {
    await assertAdmin();
  } catch (e) {
    if (e instanceof UnauthorizedError) return { ok: false, errors: ["Your admin session has expired. Sign in again."] };
    throw e;
  }
  const parsed = schema.safeParse(payload);
  if (!parsed.success) return { ok: false, errors: formatIssues(parsed.error) };
  try {
    const result = await save(parsed.data);
    revalidatePath("/", "layout");
    return { ok: true, ...result };
  } catch (e) {
    return { ok: false, errors: [m.describeError(e)] };
  }
}

async function remove(id: string, del: (id: string) => Promise<void>): Promise<ActionResult> {
  try {
    await assertAdmin();
    await del(id);
    revalidatePath("/", "layout");
    return { ok: true, id, href: "/admin" };
  } catch (e) {
    if (e instanceof UnauthorizedError) return { ok: false, errors: ["Your admin session has expired. Sign in again."] };
    return { ok: false, errors: [m.describeError(e)] };
  }
}

/* -------------------------------- Actions ------------------------------- */

export async function saveCloudAction(payload: unknown) {
  return run(cloudInput, payload, m.saveCloud);
}
export async function saveConceptAction(payload: unknown) {
  return run(conceptInput, payload, m.saveConcept);
}
export async function deleteConceptAction(id: string) {
  return remove(id, m.deleteConcept);
}
export async function saveImplementationAction(payload: unknown) {
  return run(implementationInput, payload, m.saveImplementation);
}
export async function deleteImplementationAction(id: string) {
  return remove(id, m.deleteImplementation);
}
export async function saveIntegrationAction(payload: unknown) {
  return run(integrationInput, payload, m.saveIntegration);
}
export async function deleteIntegrationAction(id: string) {
  return remove(id, m.deleteIntegration);
}
export async function saveQuestionAction(payload: unknown) {
  return run(questionInput, payload, m.saveQuestion);
}
export async function deleteQuestionAction(id: string) {
  return remove(id, m.deleteQuestion);
}
export async function saveTagAction(payload: unknown) {
  return run(tagInput, payload, m.saveTag);
}
export async function deleteTagAction(id: string) {
  return remove(id, m.deleteTag);
}
