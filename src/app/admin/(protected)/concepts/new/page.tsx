import { ConceptForm } from "@/components/admin/ConceptForm";
import { EmptyState } from "@/components/ui";
import { newConcept } from "@/lib/admin/defaults";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function NewConceptPage() {
  const clouds = await db().cloud.findMany({ orderBy: { order: "asc" }, select: { slug: true, name: true, _count: { select: { concepts: true } } } });
  const first = clouds[0];
  if (!first) return <EmptyState title="Create a cloud first" />;
  return <ConceptForm id={null} initial={{ cloudSlug: first.slug, concept: newConcept(first._count.concepts + 1) }} clouds={clouds} />;
}
