"use client";

import { useCallback, useDeferredValue, useState, type ReactNode } from "react";
import { Markdown } from "@/components/Markdown";
import { MermaidDiagram, type DiagramResult } from "@/components/MermaidDiagram";

export const inputClass =
  "w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-200 focus:border-brand-400";

export function Label({ label, required, hint, children, wide = false }: { label: string; required?: boolean; hint?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "md:col-span-2" : ""}>
      <span className="block text-xs font-semibold text-slate-600 mb-1">
        {label}
        {required ? <span className="text-rose-500"> *</span> : null}
      </span>
      {children}
      {hint ? <span className="block text-[11px] text-slate-400 mt-0.5">{hint}</span> : null}
    </div>
  );
}

export function TextField(props: { label: string; value: string; onChange: (v: string) => void; required?: boolean; hint?: ReactNode; wide?: boolean; placeholder?: string }) {
  return (
    <Label label={props.label} required={props.required} hint={props.hint} wide={props.wide}>
      <input className={inputClass} value={props.value} placeholder={props.placeholder} onChange={(e) => props.onChange(e.target.value)} aria-label={props.label} />
    </Label>
  );
}

export function NumberField(props: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <Label label={props.label}>
      <input
        type="number"
        className={inputClass}
        value={Number.isFinite(props.value) ? props.value : 0}
        onChange={(e) => props.onChange(Number.parseInt(e.target.value || "0", 10))}
        aria-label={props.label}
      />
    </Label>
  );
}

export function SelectField<T extends string>(props: {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (v: T) => void;
  required?: boolean;
  hint?: ReactNode;
  wide?: boolean;
}) {
  return (
    <Label label={props.label} required={props.required} hint={props.hint} wide={props.wide}>
      <select className={inputClass} value={props.value} onChange={(e) => props.onChange(e.target.value as T)} aria-label={props.label}>
        {props.options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </Label>
  );
}

export function CheckboxField(props: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm font-medium text-slate-700 self-end pb-2">
      <input type="checkbox" className="w-4 h-4 accent-brand-600" checked={props.checked} onChange={(e) => props.onChange(e.target.checked)} />
      {props.label}
    </label>
  );
}

/** One item per line ↔ string[] */
export function LinesField(props: { label: string; value: string[]; onChange: (v: string[]) => void; required?: boolean; rows?: number }) {
  const [text, setText] = useState(props.value.join("\n"));
  return (
    <Label label={props.label} required={props.required} hint="One per line" wide>
      <textarea
        className={`${inputClass} mono text-xs`}
        rows={props.rows ?? 4}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          props.onChange(
            e.target.value
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean),
          );
        }}
        aria-label={props.label}
      />
    </Label>
  );
}

/** Comma-separated tag slugs. Unknown tags are created on save. */
export function TagsField(props: { value: string[]; onChange: (v: string[]) => void }) {
  const [text, setText] = useState(props.value.join(", "));
  return (
    <Label label="Tags" hint="Comma-separated slugs, for example routing, sla. New tags are created on save." wide>
      <input
        className={inputClass}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          props.onChange(
            e.target.value
              .split(",")
              .map((s) => s.trim().toLowerCase())
              .filter(Boolean),
          );
        }}
        aria-label="Tags"
      />
    </Label>
  );
}

/** Markdown editor with live preview (same renderer as the read views). */
export function MarkdownField(props: { label: string; value: string; onChange: (v: string) => void; required?: boolean; rows?: number }) {
  const deferred = useDeferredValue(props.value);
  return (
    <Label label={props.label} required={props.required} wide>
      <div className="grid lg:grid-cols-2 gap-3">
        <textarea
          className={`${inputClass} mono text-xs`}
          rows={props.rows ?? 8}
          value={props.value}
          onChange={(e) => props.onChange(e.target.value)}
          aria-label={props.label}
        />
        <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 overflow-auto max-h-96" data-testid={`preview-${props.label}`}>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Live preview</div>
          {deferred.trim() ? <Markdown className="text-sm">{deferred}</Markdown> : <span className="text-xs text-slate-400">Nothing to preview</span>}
        </div>
      </div>
    </Label>
  );
}

/**
 * Mermaid editor with live parse and render. Reports validity to the form so saving is
 * blocked while the diagram has syntax errors. `name` must be stable and unique per form.
 */
export function MermaidField(props: {
  name: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  onValidity: (name: string, ok: boolean) => void;
  required?: boolean;
}) {
  const { name, onValidity } = props;
  const deferred = useDeferredValue(props.value);
  const [status, setStatus] = useState<DiagramResult | null>(null);
  const handleResult = useCallback(
    (r: DiagramResult) => {
      setStatus(r);
      onValidity(name, r.ok);
    },
    [name, onValidity],
  );
  const empty = !deferred.trim();
  return (
    <Label label={props.label} required={props.required} wide>
      <div className="grid lg:grid-cols-2 gap-3">
        <div>
          <textarea
            className={`${inputClass} mono text-xs`}
            rows={12}
            value={props.value}
            onChange={(e) => {
              props.onChange(e.target.value);
              if (!e.target.value.trim()) onValidity(name, !props.required);
            }}
            aria-label={props.label}
          />
          <div className="mt-1 text-xs" data-testid={`mermaid-status-${name}`}>
            {empty ? (
              <span className="text-slate-400">{props.required ? "A diagram is required." : "No diagram (optional)."}</span>
            ) : status?.ok ? (
              <span className="text-emerald-700">✔ Parses and renders</span>
            ) : status ? (
              <span className="text-rose-700">✖ Mermaid syntax error. Saving is blocked until it parses.</span>
            ) : (
              <span className="text-slate-400">Checking…</span>
            )}
          </div>
        </div>
        {empty ? <div className="mmd text-xs text-slate-400">Preview appears here</div> : <MermaidDiagram code={deferred} onResult={handleResult} title="Diagram preview" />}
      </div>
    </Label>
  );
}

/** Repeater for follow-up question/answer pairs. */
export function FollowUpsField(props: { value: { followUp: string; answer: string }[]; onChange: (v: { followUp: string; answer: string }[]) => void; min?: number }) {
  const { value, onChange } = props;
  const update = (i: number, patch: Partial<{ followUp: string; answer: string }>) => onChange(value.map((f, j) => (j === i ? { ...f, ...patch } : f)));
  return (
    <Label label={`Follow-ups${props.min ? ` (min. ${props.min})` : ""}`} required={Boolean(props.min)} wide>
      <div className="space-y-3">
        {value.map((f, i) => (
          <div key={i} className="rounded-lg border border-slate-200 p-3 space-y-2 bg-slate-50/50">
            <div className="flex gap-2">
              <input className={inputClass} placeholder="Follow-up question" value={f.followUp} onChange={(e) => update(i, { followUp: e.target.value })} aria-label={`Follow-up ${i + 1}`} />
              <button type="button" className="text-xs text-rose-700 hover:underline shrink-0" onClick={() => onChange(value.filter((_, j) => j !== i))}>
                Remove
              </button>
            </div>
            <textarea
              className={`${inputClass} mono text-xs`}
              rows={3}
              placeholder="Answer (Markdown)"
              value={f.answer}
              onChange={(e) => update(i, { answer: e.target.value })}
              aria-label={`Answer ${i + 1}`}
            />
          </div>
        ))}
        <button type="button" className="text-xs font-medium text-brand-700 hover:underline" onClick={() => onChange([...value, { followUp: "", answer: "" }])}>
          + Add follow-up
        </button>
      </div>
    </Label>
  );
}

export function FormSection({ title, children, description }: { title: string; children: ReactNode; description?: string }) {
  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5">
      <h2 className="font-semibold text-slate-900">{title}</h2>
      {description ? <p className="text-xs text-slate-500 mt-0.5">{description}</p> : null}
      <div className="grid md:grid-cols-2 gap-4 mt-4">{children}</div>
    </section>
  );
}

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
