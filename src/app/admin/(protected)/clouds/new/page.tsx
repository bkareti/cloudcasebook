import { CloudForm } from "@/components/admin/CloudForm";
import { newCloud } from "@/lib/admin/defaults";

export default function NewCloudPage() {
  return <CloudForm id={null} initial={newCloud()} />;
}
