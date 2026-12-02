import { TagManager } from "@/components/admin/TagManager";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function TagsAdminPage() {
  const tags = await db().tag.findMany({
    orderBy: { slug: "asc" },
    include: { _count: { select: { concepts: true, implementations: true, questions: true } } },
  });
  return (
    <TagManager
      tags={tags.map((t) => ({ id: t.id, slug: t.slug, label: t.label, uses: t._count.concepts + t._count.implementations + t._count.questions }))}
    />
  );
}
