"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState, useTransition, type ReactNode } from "react";
import type { ActionResult } from "@/lib/admin/schemas";

/** Shared state and submit logic for admin forms. */
export function useEntityForm<T>(initial: T, save: (data: T) => Promise<ActionResult>) {
  const router = useRouter();
  const [data, setData] = useState<T>(initial);
  const [invalid, setInvalid] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();

  const onValidity = useCallback((name: string, ok: boolean) => {
    setInvalid((v) => (v[name] === !ok ? v : { ...v, [name]: !ok }));
  }, []);

  const submit = (extraChecks: string[] = []) => {
    if (extraChecks.length) {
      setErrors(extraChecks);
      return;
    }
    setErrors([]);
    startTransition(async () => {
      const result = await save(data);
      if (result.ok) {
        router.push(result.href);
        router.refresh();
      } else {
        setErrors(result.errors);
      }
    });
  };

  return { data, setData, onValidity, blocked: Object.values(invalid).some(Boolean), errors, pending, submit };
}

export function FormShell(props: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  errors: string[];
  pending: boolean;
  blocked: boolean;
  saveLabel: string;
  onSave: () => void;
  onDelete?: () => Promise<ActionResult>;
  afterDeleteHref?: string;
  payloadPreview: unknown;
}) {
  const router = useRouter();
  const { onDelete } = props;
  const [showPayload, setShowPayload] = useState(false);
  const [deleting, startDelete] = useTransition();
  const [deleteError, setDeleteError] = useState<string | null>(null);

  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        props.onSave();
      }}
    >
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{props.title}</h1>
        {props.subtitle ? <p className="text-sm text-slate-600 mt-1">{props.subtitle}</p> : null}
      </div>
      {props.children}
      {props.errors.length ? (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800" data-testid="form-errors">
          <div className="font-semibold mb-1">Fix these before saving:</div>
          <ul className="list-disc pl-5 space-y-0.5">
            {props.errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {deleteError ? <p className="text-sm text-rose-700">{deleteError}</p> : null}
      <div className="flex flex-wrap items-center gap-3 sticky bottom-0 bg-slate-50/95 backdrop-blur py-3 border-t border-slate-200">
        <button
          type="submit"
          disabled={props.pending || props.blocked}
          className="text-sm font-medium px-4 py-2 rounded-lg bg-brand-600 text-white disabled:opacity-40"
          data-testid="save"
        >
          {props.pending ? "Saving…" : props.saveLabel}
        </button>
        <button type="button" className="text-sm px-3 py-2 rounded-lg border border-slate-200 bg-white" onClick={() => setShowPayload((s) => !s)}>
          {showPayload ? "Hide" : "Preview"} JSON payload
        </button>
        {props.blocked ? <span className="text-xs text-rose-700">A diagram has a syntax error, so saving is blocked.</span> : null}
        <span className="flex-1" />
        {onDelete ? (
          <button
            type="button"
            disabled={deleting}
            className="text-sm px-3 py-2 rounded-lg border border-rose-200 text-rose-700 bg-white hover:bg-rose-50"
            onClick={() => {
              if (!window.confirm("Delete this record? This cannot be undone.")) return;
              startDelete(async () => {
                const r = await onDelete();
                if (r.ok) {
                  router.push(props.afterDeleteHref ?? "/admin");
                  router.refresh();
                } else setDeleteError(r.errors.join(" "));
              });
            }}
          >
            {deleting ? "Deleting…" : "Delete"}
          </button>
        ) : null}
      </div>
      {showPayload ? (
        <pre className="text-xs bg-slate-900 text-slate-100 rounded-xl p-4 overflow-auto max-h-96">{JSON.stringify(props.payloadPreview, null, 2)}</pre>
      ) : null}
    </form>
  );
}
