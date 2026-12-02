import Link from "next/link";
import type { ReactNode } from "react";
import { splitVerify } from "@/lib/markdown/remark-verify";
import {
  DIFFICULTY_LABEL,
  DIFFICULTY_LEVEL,
  PATTERN_INFO,
  QUESTION_TYPE_LABEL,
  type DifficultyValue,
  type IntegrationPatternValue,
  type QuestionTypeValue,
} from "@/lib/enums";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`bg-white border border-slate-200 rounded-xl ${className}`}>{children}</div>;
}

export function SectionTitle({ title, subtitle }: { title: string; subtitle?: ReactNode }) {
  return (
    <div className="mb-3">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {subtitle ? <p className="text-sm text-slate-500">{subtitle}</p> : null}
    </div>
  );
}

export function Chip({ children, className = "bg-slate-100 text-slate-700", title }: { children: ReactNode; className?: string; title?: string }) {
  return (
    <span title={title} className={`inline-flex items-center gap-1 text-xs font-semibold rounded-full px-2 py-0.5 ${className}`}>
      {children}
    </span>
  );
}

/** Plain text with [verify] markers rendered as chips (for non-Markdown fields). */
export function VerifyText({ text }: { text: string }) {
  return (
    <>
      {splitVerify(text).map((s, i) =>
        s.marker ? (
          <span key={i} className="verify-chip" title="Needs verification against current Salesforce documentation">
            {s.text}
          </span>
        ) : (
          <span key={i}>{s.text}</span>
        ),
      )}
    </>
  );
}

const TYPE_CLASS: Record<QuestionTypeValue, string> = {
  SCENARIO: "bg-sky-50 text-sky-700",
  CONCEPTUAL: "bg-violet-50 text-violet-700",
  DESIGN: "bg-emerald-50 text-emerald-700",
  TRADE_OFF: "bg-orange-50 text-orange-700",
  CTA_BOARD: "bg-rose-50 text-rose-700",
};

export function TypeChip({ type }: { type: QuestionTypeValue }) {
  return <Chip className={TYPE_CLASS[type]}>{QUESTION_TYPE_LABEL[type]}</Chip>;
}

export function DifficultyChip({ difficulty }: { difficulty: DifficultyValue }) {
  const level = DIFFICULTY_LEVEL[difficulty];
  return (
    <Chip title="Difficulty">
      <span aria-hidden="true">{"●".repeat(level) + "○".repeat(4 - level)}</span> {DIFFICULTY_LABEL[difficulty]}
    </Chip>
  );
}

export function MustPrepareChip() {
  return <Chip className="bg-amber-100 text-amber-800">★ Must-prepare</Chip>;
}

export function PatternChip({ pattern }: { pattern: IntegrationPatternValue }) {
  return (
    <Chip className="bg-brand-50 text-brand-700" title={PATTERN_INFO[pattern].full}>
      {PATTERN_INFO[pattern].label}
    </Chip>
  );
}

export function CompositeBadge() {
  return (
    <Chip className="bg-teal-50 text-teal-700 border border-teal-200" title="Implementations are realistic composites, not real customers">
      ◆ Realistic composite
    </Chip>
  );
}

export function ConfidenceDots({ value, size = "w-2 h-2" }: { value: number | null | undefined; size?: string }) {
  const v = value ?? 0;
  return (
    <span className="inline-flex gap-0.5 align-middle" title={v ? `Confidence ${v}/5` : "Not rated"}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={`${size} rounded-full ${n <= v ? "bg-brand-500" : "bg-slate-200"}`} />
      ))}
    </span>
  );
}

export function ReadinessRing({ pct, size = 64 }: { pct: number; size?: number }) {
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  const off = c * (1 - Math.max(0, Math.min(100, pct)) / 100);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${pct}% readiness`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e2e8f0" strokeWidth="6" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="#1d4ed8"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={c.toFixed(1)}
        strokeDashoffset={off.toFixed(1)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text x="50%" y="52%" dominantBaseline="middle" textAnchor="middle" fontSize={size / 4.4} fontWeight="700" fill="#0b1f3a">
        {pct}%
      </text>
    </svg>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-slate-500 mb-4 truncate">
      {items.map((item, i) => (
        <span key={`${item.label}-${i}`}>
          {i > 0 ? <span className="mx-2 text-slate-300">/</span> : null}
          {item.href ? (
            <Link className="hover:text-brand-700" href={item.href}>
              {item.label}
            </Link>
          ) : (
            <span className="text-slate-800 font-medium">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <Card className="p-8 text-center">
      <div className="text-3xl mb-2" aria-hidden="true">
        🧭
      </div>
      <h2 className="font-semibold text-slate-900">{title}</h2>
      {children ? <div className="text-sm text-slate-600 mt-1 max-w-lg mx-auto">{children}</div> : null}
    </Card>
  );
}
