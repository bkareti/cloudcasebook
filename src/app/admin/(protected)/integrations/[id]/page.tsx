import { notFound } from "next/navigation";
import { IntegrationForm } from "@/components/admin/IntegrationForm";
import { mapIntegration } from "@/lib/content/mappers";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function EditIntegrationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [integration, impls] = await Promise.all([
    db().integration.findUnique({ where: { id } }),
    db().implementation.findMany({ orderBy: [{ cloud: { order: "asc" } }, { order: "asc" }], select: { id: true, title: true, cloud: { select: { name: true } } } }),
  ]);
  if (!integration) notFound();
  return (
    <IntegrationForm
      id={integration.id}
      initial={{ implementationId: integration.implementationId, integration: mapIntegration(integration) }}
      implementations={impls.map((m) => ({ id: m.id, title: m.title, cloudName: m.cloud.name }))}
    />
  );
}
