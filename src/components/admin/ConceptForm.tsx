"use client";

import { deleteConceptAction, saveConceptAction } from "@/app/admin/actions";
import {
  FollowUpsField,
  FormSection,
  LinesField,
  MarkdownField,
  MermaidField,
  NumberField,
  SelectField,
  slugify,
  TagsField,
  TextField,
} from "@/components/admin/fields";
import { FormShell, useEntityForm } from "@/components/admin/EntityForm";
import type { ConceptContent } from "@/lib/content/schema";

export interface ConceptFormState {
  cloudSlug: string;
  concept: ConceptContent;
}

export function ConceptForm({ id, initial, clouds }: { id: string | null; initial: ConceptFormState; clouds: { slug: string; name: string }[] }) {
  const f = useEntityForm(initial, (data) => saveConceptAction({ id, ...data }));
  const c = f.data.concept;
  const set = <K extends keyof ConceptContent>(k: K, v: ConceptContent[K]) => f.setData((d) => ({ ...d, concept: { ...d.concept, [k]: v } }));

  return (
    <FormShell
      title={id ? `Edit concept: ${c.title || "untitled"}` : "New concept"}
      subtitle="Every field matches the content file format, so this is exactly what export writes."
      errors={f.errors}
      pending={f.pending}
      blocked={f.blocked}
      saveLabel="Save concept"
      onSave={() => f.submit()}
      onDelete={id ? () => deleteConceptAction(id) : undefined}
      afterDeleteHref="/admin/concepts"
      payloadPreview={{ id, ...f.data }}
    >
      <FormSection title="Basics">
        <SelectField label="Cloud" value={f.data.cloudSlug} options={clouds.map((x) => [x.slug, x.name] as const)} onChange={(v) => f.setData((d) => ({ ...d, cloudSlug: v }))} required />
        <TextField
          label="Title"
          required
          value={c.title}
          onChange={(v) => {
            set("title", v);
            if (!id) set("slug", slugify(v));
          }}
        />
        <TextField label="Slug" required value={c.slug} onChange={(v) => set("slug", v)} hint="lowercase-kebab-case, unique per cloud" />
        <TextField label="Theme" value={c.theme} onChange={(v) => set("theme", v)} hint="Groups concepts on the cloud page, for example Work and routing" />
        <NumberField label="Order" value={c.order} onChange={(v) => set("order", v)} />
        <TextField label="One-line summary" required wide value={c.summary} onChange={(v) => set("summary", v)} />
      </FormSection>
      <FormSection title="Explanation">
        <MarkdownField label="Simple explanation" required value={c.simpleExplanation} onChange={(v) => set("simpleExplanation", v)} />
        <MarkdownField label="Real-world analogy" required value={c.analogy} onChange={(v) => set("analogy", v)} rows={5} />
        <MarkdownField label="Worked example" required value={c.example} onChange={(v) => set("example", v)} />
        <MermaidField name="diagramMermaid" label="Diagram (Mermaid)" value={c.diagramMermaid ?? ""} onChange={(v) => set("diagramMermaid", v || null)} onValidity={f.onValidity} />
      </FormSection>
      <FormSection title="Interview preparation">
        <LinesField label="Key points" required value={c.keyPoints} onChange={(v) => set("keyPoints", v)} />
        <MarkdownField label="Limits and gotchas" required value={c.limitsAndGotchas} onChange={(v) => set("limitsAndGotchas", v)} rows={6} />
        <MarkdownField label="How to say this in an interview" required value={c.interviewAngle} onChange={(v) => set("interviewAngle", v)} rows={6} />
        <FollowUpsField value={c.followUps} onChange={(v) => set("followUps", v)} />
        <TagsField value={c.tags} onChange={(v) => set("tags", v)} />
      </FormSection>
    </FormShell>
  );
}
