"use client";

import { saveCloudAction } from "@/app/admin/actions";
import { FormSection, MarkdownField, MermaidField, NumberField, SelectField, slugify, TextField } from "@/components/admin/fields";
import { FormShell, useEntityForm } from "@/components/admin/EntityForm";
import type { CloudContent } from "@/lib/content/schema";
import { CLOUD_KIND_LABEL, CLOUD_KINDS, CLOUD_STATUSES } from "@/lib/enums";

export function CloudForm({ id, initial }: { id: string | null; initial: CloudContent }) {
  const f = useEntityForm({ cloud: initial }, (data) => saveCloudAction({ id, ...data }));
  const c = f.data.cloud;
  const set = <K extends keyof CloudContent>(k: K, v: CloudContent[K]) => f.setData((d) => ({ cloud: { ...d.cloud, [k]: v } }));
  return (
    <FormShell
      title={id ? `Edit cloud: ${c.name}` : "New cloud"}
      subtitle="Adding a cloud needs no code. Add concepts, implementations and questions to it afterwards."
      errors={f.errors}
      pending={f.pending}
      blocked={f.blocked}
      saveLabel="Save cloud"
      onSave={() => f.submit()}
      payloadPreview={{ id, ...f.data }}
    >
      <FormSection title="Cloud">
        <TextField
          label="Name"
          required
          value={c.name}
          onChange={(v) => {
            set("name", v);
            if (!id) set("slug", slugify(v));
          }}
        />
        <TextField label="Slug" required value={c.slug} onChange={(v) => set("slug", v)} />
        <SelectField label="Status" value={c.status} options={CLOUD_STATUSES.map((s) => [s, s === "ACTIVE" ? "Active" : "Planned"] as const)} onChange={(v) => set("status", v)} />
        <SelectField label="Section" value={c.kind} options={CLOUD_KINDS.map((k) => [k, CLOUD_KIND_LABEL[k]] as const)} onChange={(v) => set("kind", v)} />
        <NumberField label="Order" value={c.order} onChange={(v) => set("order", v)} />
        <TextField label="Summary" required wide value={c.summary} onChange={(v) => set("summary", v)} />
        <MarkdownField
          label="Introduction (Markdown): what it is, how it differs from other clouds, when you need it"
          rows={14}
          value={c.introduction}
          onChange={(v) => set("introduction", v)}
        />
        <MermaidField name="conceptMap" label="Concept map fallback (Mermaid, optional; the generated map is used once the cloud has concepts)" value={c.conceptMapMermaid ?? ""} onChange={(v) => set("conceptMapMermaid", v || null)} onValidity={f.onValidity} />
      </FormSection>
    </FormShell>
  );
}
