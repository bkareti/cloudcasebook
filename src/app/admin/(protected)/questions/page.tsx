import { AdminList } from "@/components/admin/AdminList";
import { DIFFICULTY_LABEL, QUESTION_TYPE_LABEL } from "@/lib/enums";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function QuestionsAdminPage() {
  const qs = await db().interviewQuestion.findMany({
    orderBy: [{ cloud: { order: "asc" } }, { order: "asc" }],
    select: { id: true, slug: true, question: true, type: true, difficulty: true, mustPrepare: true, cloud: { select: { name: true } }, _count: { select: { followUps: true } } },
  });
  return (
    <AdminList
      title="Interview questions"
      newHref="/admin/questions/new"
      newLabel="New question"
      columns={["Slug", "Question", "Type", "Difficulty", "Follow-ups", "Cloud"]}
      rows={qs.map((q) => ({
        id: q.id,
        href: `/admin/questions/${q.id}`,
        cells: [
          `${q.mustPrepare ? "★ " : ""}${q.slug}`,
          q.question,
          QUESTION_TYPE_LABEL[q.type],
          DIFFICULTY_LABEL[q.difficulty],
          q._count.followUps,
          q.cloud.name,
        ],
      }))}
    />
  );
}
