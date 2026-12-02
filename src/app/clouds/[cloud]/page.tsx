import Link from "next/link";
import { notFound } from "next/navigation";
import { ConceptMap } from "@/components/ConceptMap";
import { Markdown } from "@/components/Markdown";
import { MermaidDiagram } from "@/components/MermaidDiagram";
import { ProgressDots, ReadinessRingLive } from "@/components/progress";
import { Breadcrumbs, Card, Chip, CompositeBadge, EmptyState, SectionTitle, VerifyText } from "@/components/ui";
import { QUESTION_TYPES, QUESTION_TYPE_LABEL } from "@/lib/enums";
import type { ProgressItem } from "@/lib/progress-store";
import { getCloudOverview } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function CloudPage({ params }: { params: Promise<{ cloud: string }> }) {
  const { cloud: slug } = await params;
  const cloud = await getCloudOverview(slug);
  if (!cloud) notFound();

  const items: ProgressItem[] = [
    ...cloud.concepts.map((c) => ({ type: "CONCEPT" as const, id: c.id })),
    ...cloud.implementations.map((m) => ({ type: "IMPLEMENTATION" as const, id: m.id })),
    ...cloud.questions.map((q) => ({ type: "QUESTION" as const, id: q.id })),
  ];
  const themes = [...new Set(cloud.concepts.map((c) => c.theme || "General"))];
  const typeCounts = QUESTION_TYPES.map((t) => [t, cloud.questions.filter((q) => q.type === t).length] as const);
  const mustCount = cloud.questions.filter((q) => q.mustPrepare).length;
  const isCore = cloud.kind === "CORE";
  const empty = !cloud.concepts.length && !cloud.implementations.length && !cloud.questions.length;

  return (
    <>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, ...(isCore ? [{ label: "Salesforce Core" }] : []), { label: cloud.name }]} />
      <div className="flex flex-col md:flex-row md:items-end gap-4 mb-6">
        <div className="flex-1">
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900">{cloud.name}</h1>
          <p className="text-slate-600 mt-2 max-w-3xl">{cloud.summary}</p>
        </div>
        <div className="flex items-center gap-4">
          <ReadinessRingLive items={items} size={72} />
          <div className="text-sm text-slate-600">
            <div>
              <strong className="text-slate-900">{cloud.concepts.length}</strong> concepts
            </div>
            {!isCore || cloud.implementations.length ? (
              <div>
                <strong className="text-slate-900">{cloud.implementations.length}</strong> implementations
              </div>
            ) : null}
            <div>
              <strong className="text-slate-900">{cloud.questions.length}</strong> questions
            </div>
          </div>
        </div>
      </div>

      {empty ? (
        <EmptyState title="No content yet">
          This cloud uses the same pages as every other cloud. Add files under <code className="mono">content/{cloud.slug}/</code> and run{" "}
          <code className="mono">npx prisma db seed</code>, or{" "}
          <Link className="text-brand-700 underline" href="/admin/concepts/new">
            add a concept in the admin
          </Link>
          .
        </EmptyState>
      ) : null}

      {cloud.introduction ? (
        <section className="mb-8">
          <SectionTitle title={isCore ? `Start here: ${cloud.name}` : `Start here: what ${cloud.name} is`} subtitle="Plain-language orientation before the detail." />
          <Card className="p-5 md:p-6">
            <Markdown>{cloud.introduction}</Markdown>
          </Card>
        </section>
      ) : null}

      {cloud.concepts.length ? (
        <section className="mb-8">
          <SectionTitle title="Concept map" subtitle="How the building blocks fit together. Select a concept to open it." />
          <ConceptMap cloudSlug={cloud.slug} cloudName={cloud.name} concepts={cloud.concepts} />
        </section>
      ) : cloud.conceptMapMermaid ? (
        <section className="mb-8">
          <SectionTitle title="Concept map" subtitle="How the building blocks fit together." />
          <MermaidDiagram code={cloud.conceptMapMermaid} title={`${cloud.name}: concept map`} />
        </section>
      ) : null}

      {cloud.concepts.length ? (
        <section className="mb-10">
          <SectionTitle title="Concepts" subtitle="Grouped by theme." />
          <div className="space-y-6">
            {themes.map((theme) => (
              <div key={theme}>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">{theme}</h3>
                <div className="grid md:grid-cols-2 gap-3">
                  {cloud.concepts
                    .filter((c) => (c.theme || "General") === theme)
                    .map((c) => (
                      <Link
                        key={c.id}
                        href={`/clouds/${cloud.slug}/concepts/${c.slug}`}
                        className="bg-white border border-slate-200 hover:border-brand-300 rounded-xl p-4 flex gap-3"
                      >
                        <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 text-xs font-semibold grid place-items-center shrink-0">{c.order}</div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-slate-900">{c.title}</div>
                          <p className="text-sm text-slate-600 mt-1 line-clamp-2">
                            <VerifyText text={c.summary} />
                          </p>
                        </div>
                        <div className="shrink-0 pt-1">
                          <ProgressDots type="CONCEPT" id={c.id} />
                        </div>
                      </Link>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {cloud.implementations.length ? (
        <section className="mb-10">
          <SectionTitle title="Implementations" subtitle="End-to-end case studies, each in a different industry." />
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {cloud.implementations.map((m) => (
              <Link
                key={m.id}
                href={`/clouds/${cloud.slug}/implementations/${m.slug}`}
                className="bg-white border border-slate-200 hover:border-brand-300 rounded-xl p-5 flex flex-col gap-2"
              >
                <div>
                  <Chip>{m.industry}</Chip>
                </div>
                <div className="font-semibold text-slate-900">{m.title}</div>
                <p className="text-sm text-slate-600 flex-1">
                  <VerifyText text={m.summary} />
                </p>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  {m.isComposite ? <CompositeBadge /> : <span />}
                  <ProgressDots type="IMPLEMENTATION" id={m.id} />
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {cloud.questions.length ? (
        <Card className="p-5 flex flex-col md:flex-row md:items-center gap-4">
          <div className="flex-1">
            <h2 className="font-semibold text-slate-900">Interview prep · {cloud.questions.length} questions</h2>
            <div className="flex flex-wrap gap-2 mt-2">
              {typeCounts.map(([t, n]) => (
                <Chip key={t}>
                  {QUESTION_TYPE_LABEL[t]} · {n}
                </Chip>
              ))}
              <Chip className="bg-amber-100 text-amber-800">★ {mustCount} must-prepare</Chip>
            </div>
          </div>
          <div className="flex gap-2">
            <Link href={`/interview?cloud=${cloud.slug}`} className="text-sm font-medium px-3 py-1.5 rounded-lg border border-slate-200 hover:border-brand-300">
              Question bank
            </Link>
            <Link href={`/interview/practice?cloud=${cloud.slug}`} className="text-sm font-medium px-3 py-1.5 rounded-lg bg-brand-600 text-white">
              Practice
            </Link>
          </div>
        </Card>
      ) : null}
    </>
  );
}
