import { AdminList } from "@/components/admin/AdminList";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ImplementationsAdminPage() {
  const impls = await db().implementation.findMany({
    orderBy: [{ cloud: { order: "asc" } }, { order: "asc" }],
    select: { id: true, title: true, industry: true, cloud: { select: { name: true } }, talkTrack: { select: { id: true } }, _count: { select: { integrations: true, decisions: true } } },
  });
  return (
    <AdminList
      title="Implementations"
      newHref="/admin/implementations/new"
      newLabel="New implementation"
      columns={["Title", "Industry", "Cloud", "Integrations", "Decisions", "Talk track"]}
      rows={impls.map((m) => ({
        id: m.id,
        href: `/admin/implementations/${m.id}`,
        cells: [m.title, m.industry, m.cloud.name, m._count.integrations, m._count.decisions, m.talkTrack ? "✔" : "–"],
      }))}
    />
  );
}
