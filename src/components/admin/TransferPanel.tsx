"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Card } from "@/components/ui";

interface DiffRow {
  kind: string;
  cloud: string | null;
  slug: string;
  status: "new" | "changed" | "unchanged";
}

const STATUS_CLASS: Record<DiffRow["status"], string> = {
  new: "bg-emerald-50 text-emerald-700",
  changed: "bg-amber-50 text-amber-800",
  unchanged: "bg-slate-100 text-slate-500",
};

export function TransferPanel() {
  const router = useRouter();
  const [fileText, setFileText] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [diff, setDiff] = useState<DiffRow[] | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [applied, setApplied] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const send = (mode: "dry-run" | "apply") =>
    start(async () => {
      if (!fileText) return;
      setErrors([]);
      const res = await fetch(`/api/admin/import?mode=${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: fileText });
      const data = (await res.json().catch(() => ({}))) as { errors?: string[]; diff?: DiffRow[]; stats?: unknown };
      if (!res.ok) {
        setErrors(data.errors ?? [`Import failed (${res.status}).`]);
        return;
      }
      if (mode === "dry-run") setDiff(data.diff ?? []);
      else {
        setApplied(JSON.stringify(data.stats, null, 2));
        setDiff(null);
        router.refresh();
      }
    });

  const counts = diff?.reduce<Record<string, number>>((acc, d) => ({ ...acc, [d.status]: (acc[d.status] ?? 0) + 1 }), {});

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Export / Import</h1>
      <div className="grid lg:grid-cols-2 gap-5">
        <Card className="p-5">
          <h2 className="font-semibold text-slate-900">Export</h2>
          <p className="text-sm text-slate-600 mt-1">
            Downloads every cloud as one JSON bundle in the same shape as the <code className="mono">/content</code> files. To commit admin edits to Git, run{" "}
            <code className="mono">npm run content:pull -- path/to/export.json</code>.
          </p>
          <a href="/api/admin/export" className="inline-block mt-4 text-sm font-medium px-4 py-2 rounded-lg bg-brand-600 text-white hover:bg-brand-700" data-testid="export">
            Download export (.json)
          </a>
        </Card>
        <Card className="p-5">
          <h2 className="font-semibold text-slate-900">Import</h2>
          <p className="text-sm text-slate-600 mt-1">
            Validates the bundle, shows a dry-run diff by slug, then applies it as an upsert. Nothing is deleted and your progress is never changed.
          </p>
          <input
            type="file"
            accept="application/json,.json"
            className="mt-4 text-sm"
            aria-label="Import file"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              setDiff(null);
              setApplied(null);
              setErrors([]);
              if (!file) return;
              setFileName(file.name);
              setFileText(await file.text());
            }}
          />
          <div className="flex gap-2 mt-3">
            <button type="button" disabled={!fileText || pending} onClick={() => send("dry-run")} className="text-sm px-3 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40">
              Dry run
            </button>
            <button
              type="button"
              disabled={!diff || pending}
              onClick={() => {
                if (window.confirm(`Apply ${fileName}? Matching slugs will be overwritten.`)) send("apply");
              }}
              className="text-sm font-medium px-3 py-1.5 rounded-lg bg-brand-600 text-white disabled:opacity-40"
            >
              Apply import
            </button>
          </div>
        </Card>
      </div>
      {errors.length ? (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          <ul className="list-disc pl-5">
            {errors.slice(0, 50).map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {diff ? (
        <Card className="p-5">
          <h2 className="font-semibold text-slate-900">Dry run: {fileName}</h2>
          <p className="text-sm text-slate-600 mt-1">
            {counts?.new ?? 0} new · {counts?.changed ?? 0} changed · {counts?.unchanged ?? 0} unchanged
          </p>
          <div className="max-h-96 overflow-y-auto mt-3">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-100">
                {diff.map((d) => (
                  <tr key={`${d.kind}:${d.cloud}:${d.slug}`}>
                    <td className="py-1.5 pr-3 text-slate-500">{d.kind}</td>
                    <td className="py-1.5 pr-3 mono text-xs">{d.cloud ? `${d.cloud}/` : ""}{d.slug}</td>
                    <td className="py-1.5">
                      <span className={`text-xs font-semibold rounded-full px-2 py-0.5 ${STATUS_CLASS[d.status]}`}>{d.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}
      {applied ? (
        <Card className="p-5">
          <h2 className="font-semibold text-emerald-800">Import applied</h2>
          <pre className="text-xs mt-2 bg-slate-900 text-slate-100 rounded-lg p-3 overflow-auto">{applied}</pre>
        </Card>
      ) : null}
    </div>
  );
}
