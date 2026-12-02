import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ProgressDots, RatedCount, ReadinessRingLive, WeakestConcepts } from "@/components/progress";
import { Card, Chip, SectionTitle } from "@/components/ui";
import { ROADMAP_CLOUDS, ROADMAP_CORE } from "@/config/roadmap";
import { getCloudsWithStats, getHomeLists } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [clouds, { must, concepts }] = await Promise.all([getCloudsWithStats(), getHomeLists()]);
  const products = clouds.filter((c) => c.kind === "PRODUCT");
  const core = clouds.filter((c) => c.kind === "CORE");
  const existing = new Set(clouds.map((c) => c.slug));
  const upcoming = ROADMAP_CLOUDS.filter((r) => !existing.has(r.slug));
  const upcomingCore = ROADMAP_CORE.filter((r) => !existing.has(r.slug));

  return (
    <>
      <section className="mb-10 rounded-2xl bg-brand-900 text-white px-6 py-8 md:px-10 md:py-10 flex flex-col md:flex-row md:items-center gap-6 md:gap-10 overflow-hidden">
        <Logo className="w-20 h-20 md:w-28 md:h-28 shrink-0" tone="dark" />
        <div className="min-w-0">
          <p className="text-sm font-medium text-sky-300">Cloud Casebook · real-world cloud architecture, case by case</p>
          <h1 className="text-2xl md:text-4xl font-bold mt-2">Explain any Salesforce cloud with confidence.</h1>
          <p className="text-slate-300 mt-3 max-w-2xl">
            Concepts, realistic implementations, integrations and interview prep, one cloud at a time. Readiness is the sum of your confidence
            ratings across every concept, implementation and question.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/interview/practice" className="inline-flex items-center min-h-11 px-4 rounded-lg bg-sky-400 text-brand-900 font-semibold hover:bg-sky-300">
              Start practising
            </Link>
            <Link href="/interview" className="inline-flex items-center min-h-11 px-4 rounded-lg border border-white/25 text-white font-medium hover:bg-white/10">
              Browse the question bank
            </Link>
          </div>
        </div>
      </section>

      <section className="mb-10">
        <SectionTitle title="Clouds" subtitle="Each cloud follows the same structure: concepts → implementations → interview prep." />
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {products.map((c) => (
            <CloudCard key={c.slug} c={c} />
          ))}
          {upcoming.map((c) => (
            <ComingNext key={c.slug} slug={c.slug} name={c.name} summary={c.summary} />
          ))}
        </div>
      </section>

      {core.length || upcomingCore.length ? (
        <section className="mb-10">
          <SectionTitle title="Salesforce Core" subtitle="Platform skills every architect is tested on, whatever the cloud: code, integration, identity, security and automation." />
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {core.map((c) => (
              <CloudCard key={c.slug} c={c} />
            ))}
            {upcomingCore.map((c) => (
              <ComingNext key={c.slug} slug={c.slug} name={c.name} summary={c.summary} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="grid lg:grid-cols-5 gap-6">
        <Card className="p-5 lg:col-span-3">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-slate-900">★ Must-prepare questions</h2>
            <Link className="text-sm text-brand-700 hover:underline" href="/interview/practice?must=1">
              Practise all →
            </Link>
          </div>
          {must.length ? (
            <ul className="divide-y divide-slate-100">
              {must.map((q) => (
                <li key={q.id} className="py-2.5 flex items-center gap-3">
                  <span className="mono text-xs text-slate-400 w-14 shrink-0">{q.slug.toUpperCase()}</span>
                  <Link className="flex-1 text-sm text-slate-800 hover:text-brand-700" href={`/interview/${q.slug}`}>
                    {q.question}
                  </Link>
                  <ProgressDots type="QUESTION" id={q.id} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">No must-prepare questions yet.</p>
          )}
        </Card>
        <Card className="p-5 lg:col-span-2">
          <h2 className="font-semibold text-slate-900 mb-3">Weakest concepts</h2>
          <WeakestConcepts concepts={concepts} />
        </Card>
      </section>
    </>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div>
      <div className="text-base font-semibold text-slate-900">{n}</div>
      <div className="text-slate-500">{label}</div>
    </div>
  );
}

type CloudCardData = Awaited<ReturnType<typeof getCloudsWithStats>>[number];

function CloudCard({ c }: { c: CloudCardData }) {
  const showCaseStudies = c.kind === "PRODUCT" || c.counts.implementations > 0;
  return (
    <Link
      href={`/clouds/${c.slug}`}
      className={`group bg-white border border-slate-200 border-t-4 ${c.kind === "CORE" ? "border-t-sky-400" : "border-t-brand-600"} hover:shadow-md hover:border-slate-300 rounded-xl p-5 flex flex-col gap-4 transition`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-semibold text-slate-900 group-hover:text-brand-700">{c.name}</div>
          <div className="mt-1">
            {c.status === "ACTIVE" ? <Chip className="bg-emerald-50 text-emerald-700">Active</Chip> : <Chip>Planned</Chip>}
          </div>
        </div>
        <ReadinessRingLive items={c.items} />
      </div>
      <p className="text-sm text-slate-600 flex-1">{c.summary}</p>
      <RatedCount items={c.items} className="text-[11px] text-slate-500" />
      <div className={`grid ${showCaseStudies ? "grid-cols-3" : "grid-cols-2"} text-center text-xs border-t border-slate-100 pt-3`}>
        <Stat n={c.counts.concepts} label="concepts" />
        {showCaseStudies ? <Stat n={c.counts.implementations} label="case studies" /> : null}
        <Stat n={c.counts.questions} label="questions" />
      </div>
    </Link>
  );
}

function ComingNext({ slug, name, summary }: { slug: string; name: string; summary: string }) {
  return (
    <div className="bg-white border border-dashed border-slate-300 rounded-xl p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-slate-700">{name}</span>
        <Chip>Coming next</Chip>
      </div>
      <p className="text-sm text-slate-500 flex-1">{summary}</p>
      <p className="text-[11px] text-slate-400">
        Add <code className="mono">content/{slug}/</code> and seed.
      </p>
    </div>
  );
}

