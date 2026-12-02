"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteTagAction, saveTagAction } from "@/app/admin/actions";
import { inputClass, slugify } from "@/components/admin/fields";
import { Card } from "@/components/ui";

interface TagRow {
  id: string;
  slug: string;
  label: string;
  uses: number;
}

export function TagManager({ tags }: { tags: TagRow[] }) {
  const router = useRouter();
  const [label, setLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; errors?: string[] }>) =>
    start(async () => {
      const r = await fn();
      if (r.ok) {
        setError(null);
        setLabel("");
        router.refresh();
      } else setError(r.errors?.join(" ") ?? "Failed");
    });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Tags</h1>
      <Card className="p-4">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => saveTagAction({ slug: slugify(label), label }));
          }}
        >
          <input className={inputClass} placeholder="New tag label, for example Data residency" value={label} onChange={(e) => setLabel(e.target.value)} aria-label="New tag label" />
          <button type="submit" disabled={pending || !label.trim()} className="text-sm font-medium px-4 py-2 rounded-lg bg-brand-600 text-white disabled:opacity-40">
            Add
          </button>
        </form>
        {error ? <p className="text-sm text-rose-700 mt-2">{error}</p> : null}
      </Card>
      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-600">
            <tr>
              <th className="p-3">Slug</th>
              <th className="p-3">Label</th>
              <th className="p-3">Used by</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tags.map((t) => (
              <tr key={t.id}>
                <td className="p-3 mono text-xs">{t.slug}</td>
                <td className="p-3">
                  <input
                    className={inputClass}
                    defaultValue={t.label}
                    aria-label={`Label for ${t.slug}`}
                    onBlur={(e) => {
                      if (e.target.value.trim() && e.target.value !== t.label) run(() => saveTagAction({ slug: t.slug, label: e.target.value }));
                    }}
                  />
                </td>
                <td className="p-3">{t.uses}</td>
                <td className="p-3 text-right">
                  <button
                    type="button"
                    className="text-rose-700 hover:underline text-xs"
                    onClick={() => {
                      if (window.confirm(`Delete tag "${t.slug}"? It will be removed from ${t.uses} item(s).`)) run(() => deleteTagAction(t.id));
                    }}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
