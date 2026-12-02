import { ImplementationForm } from "@/components/admin/ImplementationForm";
import { EmptyState } from "@/components/ui";
import { newImplementation } from "@/lib/admin/defaults";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function NewImplementationPage() {
  const clouds = await db().cloud.findMany({ orderBy: { order: "asc" }, select: { slug: true, name: true, _count: { select: { implementations: true } } } });
  const first = clouds[0];
  if (!first) return <EmptyState title="Create a cloud first" />;
  return (
    <ImplementationForm
      id={null}
      initial={{ cloudSlug: first.slug, implementation: newImplementation(first._count.implementations + 1) }}
      clouds={clouds}
      integrations={[]}
    />
  );
}
