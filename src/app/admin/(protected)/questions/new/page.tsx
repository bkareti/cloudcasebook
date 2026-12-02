import { QuestionForm } from "@/components/admin/QuestionForm";
import { EmptyState } from "@/components/ui";
import { newQuestion, nextQuestionSlug } from "@/lib/admin/defaults";
import { db } from "@/lib/db";
import { questionFormOptions } from "../options";

export const dynamic = "force-dynamic";

export default async function NewQuestionPage() {
  const options = await questionFormOptions();
  const first = options.clouds[0];
  if (!first) return <EmptyState title="Create a cloud first" />;
  const existing = await db().interviewQuestion.findMany({ where: { cloud: { slug: first.slug } }, select: { slug: true } });
  const next = nextQuestionSlug(
    existing.map((q) => q.slug),
    first.slug
      .split("-")
      .map((p) => p[0])
      .join(""),
  );
  return <QuestionForm id={null} initial={{ cloudSlug: first.slug, question: newQuestion(next.slug, next.order) }} options={options} />;
}
