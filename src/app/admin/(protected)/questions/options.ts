import { db } from "@/lib/db";

/** Select options for the question form: clouds, implementations and concepts (by slug). */
export async function questionFormOptions() {
  const [clouds, implementations, concepts] = await Promise.all([
    db().cloud.findMany({ orderBy: { order: "asc" }, select: { slug: true, name: true } }),
    db().implementation.findMany({ orderBy: { order: "asc" }, select: { slug: true, title: true, cloud: { select: { slug: true } } } }),
    db().concept.findMany({ orderBy: { order: "asc" }, select: { slug: true, title: true, cloud: { select: { slug: true } } } }),
  ]);
  return {
    clouds,
    implementations: implementations.map((m) => ({ slug: m.slug, title: m.title, cloudSlug: m.cloud.slug })),
    concepts: concepts.map((c) => ({ slug: c.slug, title: c.title, cloudSlug: c.cloud.slug })),
  };
}
