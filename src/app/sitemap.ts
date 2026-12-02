import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/site";

// Built from the database at request time, so new content appears without a rebuild.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [clouds, questions] = await Promise.all([
    db().cloud.findMany({
      where: { status: "ACTIVE" },
      select: { slug: true, updatedAt: true, concepts: { select: { slug: true, updatedAt: true } }, implementations: { select: { slug: true, updatedAt: true } } },
    }),
    db().interviewQuestion.findMany({ where: { cloud: { status: "ACTIVE" } }, select: { slug: true, updatedAt: true } }),
  ]);
  const url = (path: string) => `${siteUrl}${path}`;
  return [
    { url: url("/"), changeFrequency: "weekly", priority: 1 },
    { url: url("/interview"), changeFrequency: "weekly", priority: 0.8 },
    ...clouds.flatMap((c) => [
      { url: url(`/clouds/${c.slug}`), lastModified: c.updatedAt, changeFrequency: "weekly" as const, priority: 0.9 },
      ...c.concepts.map((x) => ({ url: url(`/clouds/${c.slug}/concepts/${x.slug}`), lastModified: x.updatedAt, priority: 0.7 })),
      ...c.implementations.map((x) => ({ url: url(`/clouds/${c.slug}/implementations/${x.slug}`), lastModified: x.updatedAt, priority: 0.7 })),
    ]),
    ...questions.map((q) => ({ url: url(`/interview/${q.slug}`), lastModified: q.updatedAt, priority: 0.6 })),
  ];
}
