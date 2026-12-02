"use client";

import { useState } from "react";
import { CONFIDENCE_LABEL, type ProgressEntityValue } from "@/lib/enums";
import { confidenceOf, saveConfidence, useProgress } from "@/lib/progress-store";

interface Props {
  entityType: ProgressEntityValue;
  entityId: string;
  compact?: boolean;
  onRated?: (value: number) => void;
}

/** 1–5 confidence rating, saved in this browser (no account needed). */
export function ConfidenceRater({ entityType, entityId, compact = false, onRated }: Props) {
  const store = useProgress();
  const value = confidenceOf(store, entityType, entityId);
  const [message, setMessage] = useState<"saved" | "error" | null>(null);

  function rate(n: number) {
    onRated?.(n);
    setMessage(saveConfidence(entityType, entityId, n) ? "saved" : "error");
  }

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {!compact ? <span className="text-xs text-slate-500">Your confidence:</span> : null}
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => rate(n)}
          title={CONFIDENCE_LABEL[n]}
          aria-pressed={value === n}
          className={`${compact ? "w-16 py-1.5" : "w-9 h-9"} rounded-lg text-sm font-semibold border transition ${
            value === n ? "bg-brand-600 text-white border-brand-600" : "bg-white text-slate-600 border-slate-200 hover:border-brand-300"
          }`}
        >
          <span className="block">{n}</span>
          {compact ? <span className={`block text-[10px] leading-tight ${value === n ? "text-brand-100" : "text-slate-500"}`}>{CONFIDENCE_LABEL[n]}</span> : null}
        </button>
      ))}
      {!compact ? <span className="text-xs text-slate-500">{CONFIDENCE_LABEL[value ?? 0]}</span> : null}
      {message === "saved" ? <span className="text-xs text-emerald-700">Saved on this device</span> : null}
      {message === "error" ? <span className="text-xs text-rose-700">Your browser blocked saving</span> : null}
    </div>
  );
}
