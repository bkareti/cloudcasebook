import { notFound } from "next/navigation";
import { ImplementationForm } from "@/components/admin/ImplementationForm";
import { implementationInclude, mapImplementation } from "@/lib/content/mappers";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function EditImplementationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [impl, clouds] = await Promise.all([
    db().implementation.findUnique({ where: { id }, include: { ...implementationInclude, cloud: { select: { slug: true } } } }),
    db().cloud.findMany({ orderBy: { order: "asc" }, select: { slug: true, name: true } }),
  ]);
  if (!impl) notFound();
  // Integrations are edited in their own form, so the implementation form gets the rest.
  const { integrations, ...core } = mapImplementation(impl);
  return (
    <ImplementationForm
      id={impl.id}
      initial={{ cloudSlug: impl.cloud.slug, implementation: core }}
      clouds={clouds}
      integrations={impl.integrations.map((g) => ({ id: g.id, name: g.name, pattern: g.pattern }))}
    />
  );
}
