import { NextResponse } from "next/server";
import { bundleReferenceIssues, bundleSchema, formatIssues } from "@/lib/content/schema";
import { applyBundle, diffBundle } from "@/lib/content/sync";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/session";

const MAX_BYTES = 20 * 1024 * 1024;

/**
 * Imports a bundle. `?mode=dry-run` (default) returns a per-slug diff without writing.
 * `?mode=apply` upserts in transactions. StudyProgress is never changed; nothing is deleted.
 */
export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const mode = new URL(request.url).searchParams.get("mode") === "apply" ? "apply" : "dry-run";

  const raw = await request.text();
  if (raw.length > MAX_BYTES) return NextResponse.json({ errors: ["File is larger than 20 MB."] }, { status: 413 });
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return NextResponse.json({ errors: ["File is not valid JSON."] }, { status: 400 });
  }
  const parsed = bundleSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ errors: formatIssues(parsed.error) }, { status: 422 });
  const refs = bundleReferenceIssues(parsed.data);
  if (refs.length) return NextResponse.json({ errors: refs }, { status: 422 });

  if (mode === "dry-run") {
    const diff = await diffBundle(db(), parsed.data);
    return NextResponse.json({ mode, diff });
  }
  const stats = await applyBundle(db(), parsed.data);
  return NextResponse.json({ mode, stats });
}
