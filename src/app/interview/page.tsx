import Link from "next/link";
import { QuestionFilterBar } from "@/components/QuestionFilterBar";
import { ProgressDots } from "@/components/progress";
import { Breadcrumbs, Card, DifficultyChip, TypeChip, VerifyText } from "@/components/ui";
import { filtersToQuery, parseQuestionFilters, type SearchParams } from "@/lib/filters";
import { getFilterOptions, listQuestions } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata = { title: "Interview prep" };

export default async function InterviewPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const filters = parseQuestionFilters(await searchParams);
  const [questions, options] = await Promise.all([listQuestions(filters), getFilterOptions()]);

  return (
    <>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Interview prep" }]} />
      <div className="flex flex-col md:flex-row md:items-end gap-4 mb-5">
        <div className="flex-1">
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900">Interview prep</h1>
          <p className="text-slate-600 mt-1">Filter the bank, open any question, or practise the filtered set with answers hidden.</p>
        </div>
        <Link
          href={`/interview/practice${filtersToQuery(filters)}`}
          className="self-start md:self-auto text-sm font-medium px-4 py-2 rounded-lg bg-brand-600 text-white hover:bg-brand-700"
        >
          ▶ Practise these ({questions.length})
        </Link>
      </div>
      <div className="mb-5">
        <QuestionFilterBar key={filtersToQuery(filters)} basePath="/interview" filters={filters} clouds={options.clouds} tags={options.tags} />
      </div>
      <div className="text-sm text-slate-500 mb-2" data-testid="q-count">
        {questions.length} question{questions.length === 1 ? "" : "s"}
      </div>
      <Card>
        {questions.length ? (
          <ul className="divide-y divide-slate-100">
            {questions.map((q) => (
              <li key={q.id}>
                <Link href={`/interview/${q.slug}`} className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4 px-4 py-3 hover:bg-slate-50">
                  <span className="mono text-xs text-slate-400 w-20 shrink-0">
                    {q.mustPrepare ? <span className="text-amber-500">★ </span> : null}
                    {q.slug.toUpperCase()}
                  </span>
                  <span className="flex-1 text-sm text-slate-800">
                    {q.question}
                    {q.summary ? (
                      <span className="block text-xs text-slate-500 mt-0.5">
                        <VerifyText text={q.summary} />
                      </span>
                    ) : null}
                  </span>
                  <span className="flex items-center gap-1.5 flex-wrap shrink-0">
                    <TypeChip type={q.type} />
                    <DifficultyChip difficulty={q.difficulty} />
                    <ProgressDots type="QUESTION" id={q.id} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="p-8 text-center text-sm text-slate-500">No questions match these filters.</p>
        )}
      </Card>
    </>
  );
}
