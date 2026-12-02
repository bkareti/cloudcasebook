import { AdminList } from "@/components/admin/AdminList";
import { PATTERN_INFO } from "@/lib/enums";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function IntegrationsAdminPage() {
  const rows = await db().integration.findMany({
    orderBy: [{ implementation: { title: "asc" } }, { order: "asc" }],
    select: { id: true, name: true, pattern: true, sourceSystem: true, targetSystem: true, implementation: { select: { title: true } } },
  });
  return (
    <AdminList
      title="Integrations"
      newHref="/admin/integrations/new"
      newLabel="New integration"
      columns={["Name", "Pattern", "Flow", "Implementation"]}
      rows={rows.map((g) => ({
        id: g.id,
        href: `/admin/integrations/${g.id}`,
        cells: [g.name, PATTERN_INFO[g.pattern].label, `${g.sourceSystem} → ${g.targetSystem}`, g.implementation.title],
      }))}
    />
  );
}
