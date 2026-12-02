"use client";

import Link from "next/link";
import { ConfidenceDots, ReadinessRing } from "@/components/ui";
import type { ProgressEntityValue } from "@/lib/enums";
import { clearProgress, confidenceOf, useProgress, type ProgressItem } from "@/lib/progress-store";
import { readinessPct } from "@/lib/readiness";

/** Confidence dots for one item, read from this browser. */
export function ProgressDots({ type, id, size }: { type: ProgressEntityValue; id: string; size?: string }) {
  const store = useProgress();
  return <ConfidenceDots value={confidenceOf(store, type, id)} size={size} />;
}

/** Readiness ring for a set of items. */
export function ReadinessRingLive({ items, size }: { items: ProgressItem[]; size?: number }) {
  const store = useProgress();
  return <ReadinessRing pct={readinessPct(items.map((i) => confidenceOf(store, i.type, i.id)))} size={size} />;
}

/** "N of M items rated". */
export function RatedCount({ items, className = "" }: { items: ProgressItem[]; className?: string }) {
  const store = useProgress();
  const rated = items.filter((i) => confidenceOf(store, i.type, i.id) !== null).length;
  return (
    <span className={className}>
      {rated} of {items.length} items rated
    </span>
  );
}

export interface ConceptRef {
  id: string;
  slug: string;
  title: string;
  cloudSlug: string;
}

/** The five lowest-rated concepts in this browser (unrated count as zero). */
export function WeakestConcepts({ concepts }: { concepts: ConceptRef[] }) {
  const store = useProgress();
  const weakest = concepts
    .map((c) => ({ ...c, confidence: confidenceOf(store, "CONCEPT", c.id) }))
    .sort((a, b) => (a.confidence ?? 0) - (b.confidence ?? 0) || a.title.localeCompare(b.title))
    .slice(0, 5);
  const anyRated = Object.keys(store).length > 0;
  return (
    <>
      <ul className="space-y-2.5">
        {weakest.map((c) => (
          <li key={c.id} className="flex items-center gap-3">
            <Link className="flex-1 text-sm text-slate-800 hover:text-brand-700" href={`/clouds/${c.cloudSlug}/concepts/${c.slug}`}>
              {c.title}
            </Link>
            <ConfidenceDots value={c.confidence} />
          </li>
        ))}
      </ul>
      <p className="text-xs text-slate-500 mt-4">
        Lowest confidence first. Unrated concepts count as zero. Ratings are saved in this browser only.
        {anyRated ? (
          <>
            {" "}
            <button
              type="button"
              className="text-brand-700 underline"
              onClick={() => {
                if (window.confirm("Clear all your ratings on this device?")) clearProgress();
              }}
            >
              Reset my progress
            </button>
          </>
        ) : null}
      </p>
    </>
  );
}
