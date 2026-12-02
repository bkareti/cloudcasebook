import Link from "next/link";
import { PracticeSession, type PracticeQuestion } from "@/components/PracticeSession";
import { Breadcrumbs, EmptyState } from "@/components/ui";
import { filtersToQuery, parseQuestionFilters, type SearchParams } from "@/lib/filters";
import { listQuestionsForPractice } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata = { title: "Practice mode" };

export default async function PracticePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const filters = parseQuestionFilters(await searchParams);
  const questions = await listQuestionsForPractice(filters);

  const deck: PracticeQuestion[] = questions.map((q) => ({
    id: q.id,
    slug: q.slug,
    question: q.question,
    type: q.type,
    difficulty: q.difficulty,
    mustPrepare: q.mustPrepare,
    cloudName: q.cloud.name,
    modelAnswer: q.modelAnswer,
    keyPointsToHit: q.keyPointsToHit,
    redFlagAnswers: q.redFlagAnswers,
    followUps: q.followUps.map((f) => ({ id: f.id, followUp: f.followUp, answer: f.answer })),
  }));

  return (
    <>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Interview prep", href: `/interview${filtersToQuery(filters)}` }, { label: "Practice mode" }]} />
      {deck.length ? (
        <PracticeSession questions={deck} />
      ) : (
        <EmptyState title="No questions match these filters">
          <Link className="text-brand-700 underline" href="/interview">
            Change filters in the question bank
          </Link>
        </EmptyState>
      )}
    </>
  );
}
