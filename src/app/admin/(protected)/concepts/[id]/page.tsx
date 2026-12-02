import { notFound } from "next/navigation";
import { ConceptForm } from "@/components/admin/ConceptForm";
import { conceptInclude, mapConcept } from "@/lib/content/mappers";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function EditConceptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [concept, clouds] = await Promise.all([
    db().concept.findUnique({ where: { id }, include: { ...conceptInclude, cloud: { select: { slug: true } } } }),
    db().cloud.findMany({ orderBy: { order: "asc" }, select: { slug: true, name: true } }),
  ]);
  if (!concept) notFound();
  return <ConceptForm id={concept.id} initial={{ cloudSlug: concept.cloud.slug, concept: mapConcept(concept) }} clouds={clouds} />;
}
