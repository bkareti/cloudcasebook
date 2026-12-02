import { notFound } from "next/navigation";
import { CloudForm } from "@/components/admin/CloudForm";
import { mapCloud } from "@/lib/content/mappers";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function EditCloudPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cloud = await db().cloud.findUnique({ where: { id } });
  if (!cloud) notFound();
  return <CloudForm id={cloud.id} initial={mapCloud(cloud)} />;
}
