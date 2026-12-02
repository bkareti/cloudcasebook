import { notFound } from "next/navigation";
import { QuestionForm } from "@/components/admin/QuestionForm";
import { mapQuestion, questionInclude } from "@/lib/content/mappers";
import { db } from "@/lib/db";
import { questionFormOptions } from "../options";

export const dynamic = "force-dynamic";

export default async function EditQuestionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [question, options] = await Promise.all([
    db().interviewQuestion.findUnique({ where: { id }, include: { ...questionInclude, cloud: { select: { slug: true } } } }),
    questionFormOptions(),
  ]);
  if (!question) notFound();
  return <QuestionForm id={question.id} initial={{ cloudSlug: question.cloud.slug, question: mapQuestion(question) }} options={options} />;
}
