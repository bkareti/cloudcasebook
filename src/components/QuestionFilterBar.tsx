"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DIFFICULTIES, DIFFICULTY_LABEL, QUESTION_TYPES, QUESTION_TYPE_LABEL } from "@/lib/enums";
import { filtersToQuery, type QuestionFilters } from "@/lib/filters";

interface Props {
  basePath: string;
  filters: QuestionFilters;
  clouds: { slug: string; name: string; status: string }[];
  tags: { slug: string; label: string }[];
}

/** Filter state lives in the URL, so filtered views are shareable and practice mode can reuse them. */
export function QuestionFilterBar({ basePath, filters, clouds, tags }: Props) {
  const router = useRouter();
  const [text, setText] = useState(filters.text);

  const apply = (next: Partial<QuestionFilters>) => router.push(`${basePath}${filtersToQuery({ ...filters, text, ...next })}`);
  const toggle = <T extends string>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const chip = (on: boolean) =>
    `text-xs font-semibold rounded-full px-2.5 py-1 border transition ${on ? "border-brand-500 bg-brand-50 text-brand-800" : "border-slate-200 bg-white text-slate-600 hover:border-brand-300"}`;
  const input = "w-full rounded-lg border border-slate-200 px-2.5 py-2 bg-white text-sm";

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 grid gap-4 md:grid-cols-[repeat(3,minmax(0,1fr))_auto] items-end">
      <label className="text-sm">
        <span className="block text-xs font-semibold text-slate-500 mb-1">Cloud</span>
        <select className={input} value={filters.cloud ?? ""} onChange={(e) => apply({ cloud: e.target.value || null })}>
          <option value="">All clouds</option>
          {clouds.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
              {c.status === "PLANNED" ? " (planned)" : ""}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm">
        <span className="block text-xs font-semibold text-slate-500 mb-1">Topic</span>
        <select className={input} value={filters.tag ?? ""} onChange={(e) => apply({ tag: e.target.value || null })}>
          <option value="">All topics</option>
          {tags.map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.label}
            </option>
          ))}
        </select>
      </label>
      <form
        className="text-sm"
        onSubmit={(e) => {
          e.preventDefault();
          apply({ text });
        }}
      >
        <span className="block text-xs font-semibold text-slate-500 mb-1">Search</span>
        <input className={input} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. archive, capacity… (Enter)" />
      </form>
      <label className="flex items-center gap-2 text-sm font-medium text-slate-700 pb-2">
        <input type="checkbox" className="w-4 h-4 accent-brand-600" checked={filters.mustPrepare} onChange={(e) => apply({ mustPrepare: e.target.checked })} />★
        Must-prepare only
      </label>
      <div className="md:col-span-4 flex flex-col sm:flex-row gap-3 sm:gap-6">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-semibold text-slate-500 mr-1">Type</span>
          {QUESTION_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={filters.types.includes(t)}
              className={chip(filters.types.includes(t))}
              onClick={() => apply({ types: toggle(filters.types, t) })}
            >
              {QUESTION_TYPE_LABEL[t]}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-semibold text-slate-500 mr-1">Difficulty</span>
          {DIFFICULTIES.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={filters.difficulties.includes(d)}
              className={chip(filters.difficulties.includes(d))}
              onClick={() => apply({ difficulties: toggle(filters.difficulties, d) })}
            >
              {DIFFICULTY_LABEL[d]}
            </button>
          ))}
        </div>
        <button type="button" className="sm:ml-auto text-xs text-slate-500 hover:text-brand-700 underline" onClick={() => router.push(basePath)}>
          Clear filters
        </button>
      </div>
    </div>
  );
}
