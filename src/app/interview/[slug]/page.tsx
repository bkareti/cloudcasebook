import Link from "next/link";
import { notFound } from "next/navigation";
import { AnswerBlock } from "@/components/AnswerBlock";
import { ConfidenceRater } from "@/components/ConfidenceRater";
import { Breadcrumbs, Chip, DifficultyChip, MustPrepareChip, TypeChip } from "@/components/ui";
import { getQuestion } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function QuestionPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const cloud = typeof sp.cloud === "string" ? sp.cloud : null;
  const q = await getQuestion(slug, cloud);
  if (!q) notFound();

  return (
    <>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Interview prep", href: "/interview" }, { label: q.slug.toUpperCase() }]} />
      <div className="mb-6">
        <div className="flex items-center gap-1.5 flex-wrap mb-2">
          <span className="mono text-xs text-slate-400">{q.slug.toUpperCase()}</span>
          {q.mustPrepare ? <MustPrepareChip /> : null}
          <TypeChip type={q.type} />
          <DifficultyChip difficulty={q.difficulty} />
          <Chip className="bg-slate-50 text-slate-500">{q.cloud.name}</Chip>
          {q.tags.map((t) => (
            <Link key={t.slug} href={`/interview?tag=${t.slug}`}>
              <Chip className="bg-slate-50 text-slate-500 hover:bg-brand-50">#{t.slug}</Chip>
            </Link>
          ))}
        </div>
        <h1 className="text-xl md:text-2xl font-bold text-slate-900 max-w-4xl">{q.question}</h1>
        <div className="flex flex-wrap gap-2 mt-3">
          {q.concept ? (
            <Link href={`/clouds/${q.cloud.slug}/concepts/${q.concept.slug}`}>
              <Chip className="bg-slate-100 text-slate-700 hover:bg-brand-50">Concept: {q.concept.title}</Chip>
            </Link>
          ) : null}
          {q.implementation ? (
            <Link href={`/clouds/${q.cloud.slug}/implementations/${q.implementation.slug}`}>
              <Chip className="bg-slate-100 text-slate-700 hover:bg-brand-50">Implementation: {q.implementation.title}</Chip>
            </Link>
          ) : null}
        </div>
        <div className="mt-4">
          <ConfidenceRater entityType="QUESTION" entityId={q.id} />
        </div>
      </div>
      <AnswerBlock modelAnswer={q.modelAnswer} keyPointsToHit={q.keyPointsToHit} redFlagAnswers={q.redFlagAnswers} followUps={q.followUps} />
    </>
  );
}
