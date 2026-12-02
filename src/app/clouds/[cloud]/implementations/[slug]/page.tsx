import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ConfidenceRater } from "@/components/ConfidenceRater";
import { Markdown } from "@/components/Markdown";
import { MermaidDiagram } from "@/components/MermaidDiagram";
import { Breadcrumbs, Card, Chip, CompositeBadge, PatternChip, VerifyText } from "@/components/ui";
import { DIRECTION_LABEL, ENTITY_KIND_LABEL, PATTERN_INFO, type IntegrationPatternValue } from "@/lib/enums";
import { getImplementation } from "@/lib/queries";

export const dynamic = "force-dynamic";

const TABS = [
  ["problem", "Problem"],
  ["solution", "Solution"],
  ["landscape", "System Landscape"],
  ["datamodel", "Data Model"],
  ["integrations", "Integrations"],
  ["decisions", "Key Decisions & Trade-offs"],
  ["talktrack", "Interview Talk Track"],
] as const;
type Tab = (typeof TABS)[number][0];

const KIND_CLASS: Record<string, string> = {
  STANDARD: "bg-slate-100 text-slate-700",
  CUSTOM: "bg-brand-50 text-brand-700",
  BIG_OBJECT: "bg-amber-50 text-amber-800",
  EXTERNAL_OBJECT: "bg-teal-50 text-teal-700",
  PLATFORM_EVENT: "bg-fuchsia-50 text-fuchsia-700",
};

function Block({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  return (
    <Card className={`p-5 md:p-6 ${className}`}>
      <h2 className="text-base font-semibold text-slate-900 mb-3">{title}</h2>
      {children}
    </Card>
  );
}

export default async function ImplementationPage({
  params,
  searchParams,
}: {
  params: Promise<{ cloud: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ cloud: cloudSlug, slug }, sp] = await Promise.all([params, searchParams]);
  const requested = typeof sp.tab === "string" ? sp.tab : "problem";
  const tab: Tab = (TABS.find(([t]) => t === requested)?.[0] ?? "problem") as Tab;
  const m = await getImplementation(cloudSlug, slug);
  if (!m) notFound();
  const base = `/clouds/${m.cloud.slug}/implementations/${m.slug}`;
  const tabLabel = TABS.find(([t]) => t === tab)?.[1] ?? "Problem";

  const patternCounts = m.integrations.reduce<Partial<Record<IntegrationPatternValue, number>>>(
    (acc, g) => ({ ...acc, [g.pattern]: (acc[g.pattern] ?? 0) + 1 }),
    {},
  );

  let body: ReactNode;
  switch (tab) {
    case "problem":
      body = (
        <div className="grid lg:grid-cols-2 gap-5">
          <Block title="Problem statement">
            <Markdown>{m.problemStatement}</Markdown>
          </Block>
          <Block title="Business context">
            <Markdown>{m.businessContext}</Markdown>
          </Block>
        </div>
      );
      break;
    case "solution":
      body = (
        <div className="space-y-5">
          <Block title="Solution overview">
            <Markdown>{m.solution}</Markdown>
          </Block>
          <div className="grid lg:grid-cols-3 gap-5">
            <Block title="🔐 Security and sharing">
              <Markdown>{m.securityAndSharing}</Markdown>
            </Block>
            <Block title="📈 LDV and performance">
              <Markdown>{m.ldvAndPerformance}</Markdown>
            </Block>
            <Block title="🧰 Governance and DevOps">
              <Markdown>{m.governanceAndDevOps}</Markdown>
            </Block>
          </div>
        </div>
      );
      break;
    case "landscape":
      body = (
        <div className="space-y-4">
          <MermaidDiagram code={m.landscapeDiagramMermaid} title={`${m.title}: system landscape`} />
          <div className="grid sm:grid-cols-3 gap-3 text-xs text-slate-600">
            <Card className="p-3">
              <strong className="text-slate-800">Solid arrows</strong>: real-time or event traffic
            </Card>
            <Card className="p-3">
              <strong className="text-slate-800">Dotted arrows</strong>: batch or virtualised access
            </Card>
            <Card className="p-3">
              <strong className="text-slate-800">Cylinders</strong>: systems of record outside Salesforce
            </Card>
          </div>
        </div>
      );
      break;
    case "datamodel":
      body = (
        <div className="space-y-5">
          <MermaidDiagram code={m.dataModelDiagramMermaid} title={`${m.title}: data model`} />
          <Card className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-600">
                <tr>
                  <th className="p-3">Object</th>
                  <th className="p-3">Kind</th>
                  <th className="p-3">Key fields</th>
                  <th className="p-3">Relationships</th>
                  <th className="p-3">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {m.dataEntities.map((e) => (
                  <tr key={e.id} className="align-top">
                    <td className="p-3 font-medium text-slate-900 mono text-xs">{e.objectName}</td>
                    <td className="p-3">
                      <Chip className={KIND_CLASS[e.kind]}>{ENTITY_KIND_LABEL[e.kind]}</Chip>
                    </td>
                    <td className="p-3 text-slate-600">
                      <ul className="space-y-0.5">
                        {e.keyFields.map((f) => (
                          <li key={f} className="mono text-xs">
                            {f}
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="p-3 text-slate-600">
                      <Markdown inline>{e.relationships}</Markdown>
                    </td>
                    <td className="p-3 text-slate-600">
                      <VerifyText text={e.purpose} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      );
      break;
    case "integrations":
      body = (
        <>
          <div className="flex flex-wrap gap-2 mb-4">
            {Object.entries(patternCounts).map(([p, n]) => (
              <Chip key={p} className="bg-brand-50 text-brand-700">
                {PATTERN_INFO[p as IntegrationPatternValue].label} × {n}
              </Chip>
            ))}
          </div>
          <div className="space-y-4">
            {m.integrations.map((g, i) => (
              <Card key={g.id} className="p-5">
                <div className="flex items-start gap-3 flex-wrap">
                  <div className="w-7 h-7 rounded-lg bg-brand-600 text-white text-xs font-semibold grid place-items-center">{i + 1}</div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-slate-900">{g.name}</h3>
                    <div className="text-sm text-slate-600 mt-0.5">
                      {g.sourceSystem} <span className="text-slate-400">{g.direction === "BIDIRECTIONAL" ? "⇄" : "→"}</span> {g.targetSystem}{" "}
                      <Chip className="bg-slate-100 text-slate-600 ml-1">{DIRECTION_LABEL[g.direction]}</Chip>
                    </div>
                  </div>
                  <PatternChip pattern={g.pattern} />
                </div>
                <div className="mt-4 rounded-lg bg-brand-50/60 border border-brand-100 p-3">
                  <div className="text-xs font-semibold text-brand-900 mb-1">Why this pattern</div>
                  <Markdown className="text-sm">{g.patternRationale}</Markdown>
                </div>
                <dl className="grid md:grid-cols-2 gap-x-6 gap-y-3 mt-4 text-sm">
                  {(
                    [
                      ["Protocol / API", g.protocolOrApi],
                      ["Middleware", g.middleware ?? "None"],
                      ["Frequency / volume", g.frequencyVolume],
                      ["Error handling and retry", g.errorHandlingRetry],
                      ["Security / auth", g.securityAuth],
                    ] as const
                  ).map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{label}</dt>
                      <dd className="text-slate-700 mt-0.5">
                        <Markdown inline>{value}</Markdown>
                      </dd>
                    </div>
                  ))}
                </dl>
              </Card>
            ))}
          </div>
        </>
      );
      break;
    case "decisions":
      body = (
        <div className="space-y-4">
          {m.decisions.map((d, i) => (
            <Card key={d.id} className="p-5 md:p-6">
              <div className="flex items-center gap-2 mb-1">
                <Chip className="bg-slate-900 text-white">ADR-{String(i + 1).padStart(2, "0")}</Chip>
                <h3 className="font-semibold text-slate-900">{d.title}</h3>
              </div>
              <p className="text-sm text-slate-600">
                <strong className="text-slate-800">Context:</strong> <VerifyText text={d.context} />
              </p>
              <p className="text-sm text-slate-800 mt-2 font-medium">{d.decision}</p>
              <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-2 mt-3">
                {d.optionsConsidered.map((o) => {
                  const chosen = o === d.chosenOption;
                  return (
                    <div
                      key={o}
                      className={`rounded-lg border p-3 text-sm ${chosen ? "border-emerald-300 bg-emerald-50 text-emerald-900" : "border-slate-200 text-slate-600"}`}
                    >
                      {chosen ? "✅ " : ""}
                      <VerifyText text={o} />
                    </div>
                  );
                })}
              </div>
              <div className="grid md:grid-cols-2 gap-4 mt-4">
                <div>
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Rationale</div>
                  <Markdown className="text-sm">{d.rationale}</Markdown>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Trade-offs accepted</div>
                  <Markdown className="text-sm">{d.tradeoffs}</Markdown>
                </div>
              </div>
            </Card>
          ))}
        </div>
      );
      break;
    case "talktrack":
      body = (
        <div className="space-y-5">
          {m.talkTrack ? (
            <>
              <div className="rounded-xl border border-brand-200 bg-gradient-to-br from-brand-50 to-white p-5 md:p-6">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base font-semibold text-brand-900">🎤 Two-minute pitch</h2>
                  <Chip className="bg-white text-brand-700 border border-brand-200">≈ 2 min spoken</Chip>
                </div>
                <Markdown>{m.talkTrack.twoMinutePitch}</Markdown>
              </div>
              <div className="grid lg:grid-cols-2 gap-5">
                <Block title="⭐ STAR story">
                  <Markdown>{m.talkTrack.starStory}</Markdown>
                </Block>
                <div className="space-y-5">
                  <Block title="🔁 What I'd do differently">
                    <Markdown>{m.talkTrack.whatIdDoDifferently}</Markdown>
                  </Block>
                  <Block title="🧭 Lessons learned">
                    <Markdown>{m.lessonsLearned}</Markdown>
                  </Block>
                </div>
              </div>
            </>
          ) : (
            <Card className="p-6 text-sm text-slate-600">No talk track yet. Add one in the admin.</Card>
          )}
          <Block title="📊 Outcomes and metrics">
            <Markdown>{m.outcomesMetrics}</Markdown>
          </Block>
          {m.questions.length ? (
            <Card className="p-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Practise questions on this implementation</div>
              <ul className="space-y-1.5 text-sm">
                {m.questions.map((q) => (
                  <li key={q.slug}>
                    <Link className="text-slate-700 hover:text-brand-700" href={`/interview/${q.slug}`}>
                      {q.mustPrepare ? "★ " : ""}
                      {q.question}
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>
      );
      break;
  }

  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: m.cloud.name, href: `/clouds/${m.cloud.slug}` },
          { label: m.title, href: base },
          { label: tabLabel },
        ]}
      />
      <div className="mb-5">
        <div className="flex items-center gap-2 flex-wrap mb-2">
          <Chip>{m.industry}</Chip>
          {m.isComposite ? <CompositeBadge /> : null}
          {m.tags.map((t) => (
            <Chip key={t.slug} className="bg-slate-50 text-slate-500">
              #{t.slug}
            </Chip>
          ))}
        </div>
        <h1 className="text-2xl md:text-3xl font-bold text-slate-900">{m.title}</h1>
        <p className="text-slate-600 mt-2 max-w-3xl">
          <VerifyText text={m.summary} />
        </p>
        <p className="text-xs text-slate-500 mt-2">
          <VerifyText text={m.scale} />
        </p>
        <div className="mt-3">
          <ConfidenceRater entityType="IMPLEMENTATION" entityId={m.id} />
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto border-b border-slate-200 mb-6" role="tablist" aria-label="Implementation sections">
        {TABS.map(([t, label]) => (
          <Link
            key={t}
            role="tab"
            aria-selected={t === tab}
            href={`${base}?tab=${t}`}
            scroll={false}
            className={`whitespace-nowrap px-3 py-2 text-sm font-medium border-b-2 rounded-t-lg ${
              t === tab ? "text-brand-900 border-brand-600 bg-white" : "text-slate-500 border-transparent hover:text-slate-800"
            }`}
          >
            {label}
          </Link>
        ))}
      </nav>
      <div role="tabpanel">{body}</div>
    </>
  );
}
