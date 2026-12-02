import { IntegrationForm } from "@/components/admin/IntegrationForm";
import { EmptyState } from "@/components/ui";
import { newIntegration } from "@/lib/admin/defaults";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function NewIntegrationPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const impls = await db().implementation.findMany({
    orderBy: [{ cloud: { order: "asc" } }, { order: "asc" }],
    select: { id: true, title: true, cloud: { select: { name: true } } },
  });
  const requested = typeof sp.implementationId === "string" ? sp.implementationId : null;
  const selected = impls.find((m) => m.id === requested) ?? impls[0];
  if (!selected) return <EmptyState title="Create an implementation first" />;
  const implementationId = selected.id;
  return (
    <IntegrationForm
      id={null}
      initial={{ implementationId, integration: newIntegration() }}
      implementations={impls.map((m) => ({ id: m.id, title: m.title, cloudName: m.cloud.name }))}
    />
  );
}
