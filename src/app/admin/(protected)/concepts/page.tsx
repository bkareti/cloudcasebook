import { AdminList } from "@/components/admin/AdminList";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ConceptsAdminPage() {
  const concepts = await db().concept.findMany({
    orderBy: [{ cloud: { order: "asc" } }, { order: "asc" }],
    select: { id: true, title: true, slug: true, theme: true, order: true, cloud: { select: { name: true } } },
  });
  return (
    <AdminList
      title="Concepts"
      newHref="/admin/concepts/new"
      newLabel="New concept"
      columns={["#", "Title", "Slug", "Theme", "Cloud"]}
      rows={concepts.map((c) => ({ id: c.id, href: `/admin/concepts/${c.id}`, cells: [c.order, c.title, c.slug, c.theme, c.cloud.name] }))}
    />
  );
}
