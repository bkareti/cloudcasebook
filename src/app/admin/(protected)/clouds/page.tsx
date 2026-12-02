import { AdminList } from "@/components/admin/AdminList";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CloudsAdminPage() {
  const clouds = await db().cloud.findMany({ orderBy: { order: "asc" }, include: { _count: { select: { concepts: true, implementations: true, questions: true } } } });
  return (
    <AdminList
      title="Clouds"
      newHref="/admin/clouds/new"
      newLabel="New cloud"
      columns={["Name", "Slug", "Status", "Concepts", "Implementations", "Questions"]}
      rows={clouds.map((c) => ({
        id: c.id,
        href: `/admin/clouds/${c.id}`,
        cells: [c.name, c.slug, c.status, c._count.concepts, c._count.implementations, c._count.questions],
      }))}
    />
  );
}
