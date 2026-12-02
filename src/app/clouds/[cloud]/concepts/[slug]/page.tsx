import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ConfidenceRater } from "@/components/ConfidenceRater";
import { FollowUpList } from "@/components/FollowUpList";
import { Markdown } from "@/components/Markdown";
import { MermaidDiagram } from "@/components/MermaidDiagram";
import { Breadcrumbs, Card, Chip, VerifyText } from "@/components/ui";
import { getConcept } from "@/lib/queries";

export const dynamic = "force-dynamic";

const TOC = [
  ["simple", "Simple explanation"],
  ["analogy", "Real-world analogy"],
  ["example", "Worked example"],
  ["diagram", "Diagram"],
  ["keypoints", "Key points"],
  ["gotchas", "Limits and gotchas"],
  ["interview", "How to say this in an interview"],
  ["followups", "Common follow-ups"],
] as const;

function Section({ id, title, icon, children }: { id: string; title: string; icon: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20">
      <Card className="p-5 md:p-6">
        <h2 className="text-base font-semibold text-slate-900 mb-3">
          <span aria-hidden="true">{icon}</span> {title}
        </h2>
        {children}
      </Card>
    </section>
  );
}

export default async function ConceptPage({ params }: { params: Promise<{ cloud: string; slug: string }> }) {
  const { cloud: cloudSlug, slug } = await params;
  const data = await getConcept(cloudSlug, slug);
  if (!data) notFound();
  const { concept: c, siblings, related } = data;
  const idx = siblings.findIndex((s) => s.slug === c.slug);
  const prev = idx > 0 ? siblings[idx - 1] : undefined;
  const next = idx >= 0 && idx < siblings.length - 1 ? siblings[idx + 1] : undefined;

  return (
    <>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: c.cloud.name, href: `/clouds/${c.cloud.slug}` }, { label: c.title }]} />
      <div className="mb-6">
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
          <Chip>
            Concept {idx + 1} of {siblings.length}
          </Chip>
          {c.theme ? <span>{c.theme}</span> : null}
        </div>
        <h1 className="text-2xl md:text-3xl font-bold text-slate-900">{c.title}</h1>
        <p className="text-slate-600 mt-2 max-w-3xl">
          <VerifyText text={c.summary} />
        </p>
        <div className="mt-4">
          <ConfidenceRater entityType="CONCEPT" entityId={c.id} />
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_240px] gap-6">
        <div className="space-y-5 min-w-0">
          <Section id="simple" title="Simple explanation" icon="💡">
            <Markdown>{c.simpleExplanation}</Markdown>
          </Section>
          <Section id="analogy" title="Real-world analogy" icon="🧩">
            <Markdown>{c.analogy}</Markdown>
          </Section>
          <Section id="example" title="Worked example" icon="🛠">
            <Markdown>{c.example}</Markdown>
          </Section>
          {c.diagramMermaid ? (
            <Section id="diagram" title="Diagram" icon="🗺">
              <MermaidDiagram code={c.diagramMermaid} title={c.title} />
            </Section>
          ) : null}
          <Section id="keypoints" title="Key points" icon="📌">
            <ul className="space-y-2">
              {c.keyPoints.map((k, i) => (
                <li key={i} className="flex gap-2 text-sm text-slate-700">
                  <span className="text-brand-500 mt-0.5" aria-hidden="true">
                    ✔
                  </span>
                  <Markdown inline>{k}</Markdown>
                </li>
              ))}
            </ul>
          </Section>
          <Section id="gotchas" title="Limits and gotchas" icon="⚠️">
            <Markdown>{c.limitsAndGotchas}</Markdown>
          </Section>
          <section id="interview" className="scroll-mt-20">
            <div className="rounded-xl border border-brand-200 bg-gradient-to-br from-brand-50 to-white p-5 md:p-6">
              <h2 className="text-base font-semibold text-brand-900 mb-3">🎤 How to say this in an interview</h2>
              <Markdown>{c.interviewAngle}</Markdown>
            </div>
          </section>
          {c.followUps.length ? (
            <Section id="followups" title="Common follow-ups" icon="↪">
              <FollowUpList items={c.followUps} />
            </Section>
          ) : null}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 self-start">
          <Card className="p-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">On this page</div>
            <nav className="flex flex-col gap-1 text-sm">
              {TOC.map(([id, label]) => (
                <a key={id} className="text-slate-600 hover:text-brand-700" href={`#${id}`}>
                  {label}
                </a>
              ))}
            </nav>
          </Card>
          {related.length ? (
            <Card className="p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Related questions</div>
              <ul className="space-y-2 text-sm">
                {related.map((q) => (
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
          {c.tags.length ? (
            <Card className="p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Tags</div>
              <div className="flex flex-wrap gap-1.5">
                {c.tags.map((t) => (
                  <Link key={t.slug} href={`/interview?tag=${t.slug}`}>
                    <Chip className="bg-slate-100 text-slate-600 hover:bg-brand-50">#{t.slug}</Chip>
                  </Link>
                ))}
              </div>
            </Card>
          ) : null}
        </aside>
      </div>

      <div className="flex justify-between mt-10 pt-6 border-t border-slate-200 text-sm">
        {prev ? (
          <Link className="text-brand-700 hover:underline" href={`/clouds/${c.cloud.slug}/concepts/${prev.slug}`}>
            ← {prev.title}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link className="text-brand-700 hover:underline" href={`/clouds/${c.cloud.slug}/concepts/${next.slug}`}>
            {next.title} →
          </Link>
        ) : (
          <span />
        )}
      </div>
    </>
  );
}
