import Link from "next/link";
import type { ReactNode } from "react";

export interface ConceptMapItem {
  id: string;
  slug: string;
  title: string;
  order: number;
  theme: string | null;
}

/**
 * The concept map: the cloud at the top, then one card per theme with its numbered concepts.
 * Built from the concepts themselves, so every cloud gets a map and each item opens its concept.
 */
export function ConceptMap({ cloudSlug, cloudName, concepts }: { cloudSlug: string; cloudName: string; concepts: ConceptMapItem[] }) {
  const sorted = [...concepts].sort((a, b) => a.order - b.order);
  const themes = [...new Set(sorted.map((c) => c.theme || "General"))];

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 md:p-6">
      <div className="flex justify-center">
        <div className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-brand-900 px-6 py-3 text-white shadow-sm">
          <CloudIcon className="h-5 w-5 text-sky-300" />
          <span className="font-display text-base font-semibold leading-none">{cloudName}</span>
        </div>
      </div>
      {/* A short stem joins the cloud to the theme cards below. */}
      <div className="mx-auto h-5 w-px bg-brand-200" aria-hidden="true" />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {themes.map((theme) => {
          const items = sorted.filter((c) => (c.theme || "General") === theme);
          return (
            <section key={theme} className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
                  <ThemeIcon theme={theme} className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1 leading-snug">{theme}</span>
                <span className="text-xs font-normal text-slate-400">{items.length}</span>
              </h3>
              <ul className="space-y-0.5">
                {items.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/clouds/${cloudSlug}/concepts/${c.slug}`}
                      className="group flex items-start gap-2.5 rounded-lg px-1.5 py-1.5 text-[13px] leading-snug text-slate-600 hover:bg-brand-50 hover:text-brand-800"
                    >
                      <span className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-md bg-slate-100 text-[11px] font-semibold text-slate-600 group-hover:bg-brand-100 group-hover:text-brand-700">
                        {c.order}
                      </span>
                      <span className="min-w-0">{c.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

/* ── Icons (24×24 outline, stroke follows currentColor) ───────────────────────────────── */

function Svg({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {children}
    </svg>
  );
}

function CloudIcon({ className }: { className?: string }) {
  return (
    <Svg className={className}>
      <path d="M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.1 9.2 4.5 4.5 0 0 0 7 18z" />
    </Svg>
  );
}

const ICONS: Record<string, ReactNode> = {
  inbox: <><path d="M4 13h4l1.5 3h5L16 13h4" /><path d="M4 13 6.5 5h11L20 13v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" /></>,
  route: <><circle cx="6" cy="18" r="2" /><circle cx="18" cy="6" r="2" /><path d="M8 18h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7" /></>,
  clock: <><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 2" /></>,
  bolt: <path d="M13 3 5 14h6l-1 7 8-11h-6z" />,
  sparkles: <><path d="M12 4l1.6 4.4L18 10l-4.4 1.6L12 16l-1.6-4.4L6 10l4.4-1.6z" /><path d="M18 16l.7 1.8L20.5 18.5l-1.8.7L18 21l-.7-1.8-1.8-.7 1.8-.7z" /></>,
  chart: <><path d="M4 20h16" /><path d="M7 16v-5" /><path d="M12 16V7" /><path d="M17 16v-8" /></>,
  layers: <><path d="m12 4 8 4-8 4-8-4z" /><path d="m4 12 8 4 8-4" /><path d="m4 16 8 4 8-4" /></>,
  shield: <><path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z" /><path d="m9 12 2 2 4-4" /></>,
  database: <><ellipse cx="12" cy="6" rx="7" ry="3" /><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6" /><path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" /></>,
  plug: <><path d="M9 7V3" /><path d="M15 7V3" /><path d="M7 7h10v4a5 5 0 0 1-10 0z" /><path d="M12 16v5" /></>,
  users: <><circle cx="9" cy="8" r="3" /><path d="M3 20a6 6 0 0 1 12 0" /><path d="M16 5a3 3 0 0 1 0 6" /><path d="M21 20a6 6 0 0 0-4-5.6" /></>,
  key: <><circle cx="8" cy="15" r="4" /><path d="m11 12 8-8" /><path d="m16 7 2 2" /></>,
  code: <><path d="m8 8-4 4 4 4" /><path d="m16 8 4 4-4 4" /></>,
  flow: <><rect x="4" y="4" width="6" height="5" rx="1" /><rect x="14" y="15" width="6" height="5" rx="1" /><path d="M7 9v4a2 2 0 0 0 2 2h5" /></>,
  globe: <><circle cx="12" cy="12" r="8" /><path d="M4 12h16" /><path d="M12 4a12 12 0 0 1 0 16" /><path d="M12 4a12 12 0 0 0 0 16" /></>,
  dollar: <><path d="M12 3v18" /><path d="M16 7.5C16 6 14.2 5 12 5s-4 1-4 2.8S9.8 10.5 12 11s4 1.4 4 3.2S14.2 17 12 17s-4-1-4-2.5" /></>,
  rocket: <><path d="M5 19c1-3 2.5-4.5 4-5" /><path d="M9 15l-3-3 2-4h5l6-5c0 4-1 7-5 11v5l-4 2z" /></>,
  dot: <circle cx="12" cy="12" r="3" />,
};

/** Picks an icon from words in the theme name; themes vary by cloud, so this is a best match. */
function iconFor(theme: string): string {
  const t = theme.toLowerCase();
  const rules: [RegExp, string][] = [
    [/intake|channel|messag|reach/, "inbox"],
    [/rout|work|case/, "route"],
    [/commit|sla|entitle|schedul/, "clock"],
    [/productiv|sell|pipeline|forecast/, "bolt"],
    [/\bai\b|agent|ground|self-service/, "sparkles"],
    [/analy|operate|scale|run it|perform/, "chart"],
    [/foundation|basics|core/, "layers"],
    [/secur|trust|govern|complian|privacy/, "shield"],
    [/data|model|unify|connect/, "database"],
    [/integrat|api/, "plug"],
    [/identity|sso|auth/, "key"],
    [/apex|code|develop|devops/, "code"],
    [/automat|flow|process/, "flow"],
    [/portal|site|external|partner|social|program|grant|licens|inspect/, "globe"],
    [/quote|price|revenue|billing|order|contract/, "dollar"],
    [/deliver|launch/, "rocket"],
    [/people|customer|constituent|account/, "users"],
  ];
  return rules.find(([re]) => re.test(t))?.[1] ?? "dot";
}

function ThemeIcon({ theme, className }: { theme: string; className?: string }) {
  return <Svg className={className}>{ICONS[iconFor(theme)]}</Svg>;
}
