import { NextResponse } from "next/server";
import { exportBundle } from "@/lib/content/sync";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/session";

/** Downloads all content as one JSON bundle (same shape as /content). Admin only. */
export async function GET(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const cloud = new URL(request.url).searchParams.get("cloud") ?? undefined;
  const bundle = await exportBundle(db(), { cloudSlug: cloud });
  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(`${JSON.stringify(bundle, null, 2)}\n`, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="cloud-casebook-export-${date}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
