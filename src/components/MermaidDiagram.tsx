"use client";

import { useEffect, useId, useState } from "react";
import { DiagramPreview } from "@/components/DiagramPreview";

type MermaidApi = (typeof import("mermaid"))["default"];

let mermaidPromise: Promise<MermaidApi> | null = null;
let renderSeq = 0;

function loadMermaid(): Promise<MermaidApi> {
  if (!mermaidPromise) {
    mermaidPromise = import("mermaid").then(({ default: mermaid }) => {
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: "strict",
        theme: "base",
        themeVariables: {
          primaryColor: "#eff6ff",
          primaryBorderColor: "#1d4ed8",
          primaryTextColor: "#0b1f3a",
          lineColor: "#64748b",
          secondaryColor: "#f1f5f9",
          tertiaryColor: "#fff7ed",
          fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif",
          fontSize: "14px",
        },
        // Plain SVG text labels instead of HTML inside <foreignObject>. Mermaid then measures and
        // wraps each label itself, so text can't be clipped when the browser's font metrics differ.
        htmlLabels: false,
        flowchart: { curve: "basis" },
      });
      return mermaid;
    });
  }
  return mermaidPromise;
}

export interface DiagramResult {
  ok: boolean;
  error?: string;
}

/** Parses a diagram without rendering it. Used by admin forms to block saving invalid Mermaid. */
export async function validateMermaid(code: string): Promise<DiagramResult> {
  try {
    const mermaid = await loadMermaid();
    await mermaid.parse(code);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: String((e as Error)?.message ?? e) };
  }
}

interface RenderState {
  code: string;
  svg?: string;
  error?: string;
}

/** Renders Mermaid source client-side (stored as text so it stays editable). */
export function MermaidDiagram({
  code,
  onResult,
  title,
  expandable = true,
}: {
  code: string;
  onResult?: (r: DiagramResult) => void;
  /** Shown in the preview header. */
  title?: string;
  /** Click to open a full-screen preview with zoom and pan. */
  expandable?: boolean;
}) {
  const baseId = `mmd${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [state, setState] = useState<RenderState>({ code: "" });
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const source = code.trim();
    (async () => {
      const mermaid = await loadMermaid();
      renderSeq += 1;
      const renderId = `${baseId}-${renderSeq}`;
      try {
        await mermaid.parse(source);
        const { svg } = await mermaid.render(renderId, source);
        if (!cancelled) {
          setState({ code, svg });
          onResult?.({ ok: true });
        }
      } catch (e) {
        document.getElementById(`d${renderId}`)?.remove();
        const error = String((e as Error)?.message ?? e);
        if (!cancelled) {
          setState({ code, error });
          onResult?.({ ok: false, error });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [code, baseId, onResult]);

  const current = state.code === code;
  if (current && state.error) {
    return (
      <div className="mmd mmd-error" role="alert">
        Diagram error: {state.error}
      </div>
    );
  }
  if (current && state.svg) {
    if (!expandable) return <div className="mmd" role="img" aria-label={title ?? "Diagram"} dangerouslySetInnerHTML={{ __html: state.svg }} />;
    return (
      <div className="group relative">
        <div
          className="mmd mmd-zoomable"
          role="button"
          tabIndex={0}
          aria-label={`${title ?? "Diagram"}. Open a larger preview`}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setOpen(true);
            }
          }}
          dangerouslySetInnerHTML={{ __html: state.svg }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white/95 px-2 py-1 text-[11px] font-medium text-slate-600 shadow-sm transition group-hover:border-brand-300 group-hover:text-brand-700"
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 4h5v5M9 20H4v-5M20 4l-6 6M4 20l6-6" />
          </svg>
          Expand
        </span>
        {open ? <DiagramPreview svg={state.svg} title={title} onClose={() => setOpen(false)} /> : null}
      </div>
    );
  }
  return (
    <div className="mmd" aria-busy="true">
      <span className="text-xs text-slate-400">Rendering diagram…</span>
    </div>
  );
}
