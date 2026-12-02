"use client";

import { deleteIntegrationAction, saveIntegrationAction } from "@/app/admin/actions";
import { FormSection, MarkdownField, SelectField, TextField } from "@/components/admin/fields";
import { FormShell, useEntityForm } from "@/components/admin/EntityForm";
import type { IntegrationContent } from "@/lib/content/schema";
import { DIRECTIONS, DIRECTION_LABEL, INTEGRATION_PATTERNS, PATTERN_INFO } from "@/lib/enums";

export interface IntegrationFormState {
  implementationId: string;
  integration: IntegrationContent;
}

export function IntegrationForm({
  id,
  initial,
  implementations,
}: {
  id: string | null;
  initial: IntegrationFormState;
  implementations: { id: string; title: string; cloudName: string }[];
}) {
  const f = useEntityForm(initial, (data) => saveIntegrationAction({ id, ...data }));
  const g = f.data.integration;
  const set = <K extends keyof IntegrationContent>(k: K, v: IntegrationContent[K]) => f.setData((d) => ({ ...d, integration: { ...d.integration, [k]: v } }));

  return (
    <FormShell
      title={id ? `Edit integration: ${g.name || "untitled"}` : "New integration"}
      subtitle="Every integration names a pattern and explains why that pattern fits."
      errors={f.errors}
      pending={f.pending}
      blocked={f.blocked}
      saveLabel="Save integration"
      onSave={() => f.submit()}
      onDelete={id ? () => deleteIntegrationAction(id) : undefined}
      afterDeleteHref="/admin/integrations"
      payloadPreview={{ id, ...f.data }}
    >
      <FormSection title="Integration">
        <SelectField
          label="Implementation"
          required
          wide
          value={f.data.implementationId}
          options={implementations.map((m) => [m.id, `${m.cloudName} · ${m.title}`] as const)}
          onChange={(v) => f.setData((d) => ({ ...d, implementationId: v }))}
        />
        <TextField label="Name" required wide value={g.name} onChange={(v) => set("name", v)} />
        <TextField label="Source system" required value={g.sourceSystem} onChange={(v) => set("sourceSystem", v)} />
        <TextField label="Target system" required value={g.targetSystem} onChange={(v) => set("targetSystem", v)} />
        <SelectField
          label="Pattern"
          required
          wide
          value={g.pattern}
          options={INTEGRATION_PATTERNS.map((p) => [p, PATTERN_INFO[p].full] as const)}
          onChange={(v) => set("pattern", v)}
          hint={<span className="block mt-1 text-brand-900 bg-brand-50 border border-brand-100 rounded-lg p-2">{PATTERN_INFO[g.pattern].help}</span>}
        />
        <SelectField label="Direction (relative to Salesforce)" required value={g.direction} options={DIRECTIONS.map((x) => [x, DIRECTION_LABEL[x]] as const)} onChange={(v) => set("direction", v)} />
        <TextField label="Middleware" value={g.middleware ?? ""} onChange={(v) => set("middleware", v || null)} />
        <TextField label="Protocol / API" required wide value={g.protocolOrApi} onChange={(v) => set("protocolOrApi", v)} />
        <TextField label="Frequency / volume" required wide value={g.frequencyVolume} onChange={(v) => set("frequencyVolume", v)} />
      </FormSection>
      <FormSection title="Justification and operations">
        <MarkdownField label="Why this pattern" required value={g.patternRationale} onChange={(v) => set("patternRationale", v)} rows={6} />
        <MarkdownField label="Error handling and retry" required value={g.errorHandlingRetry} onChange={(v) => set("errorHandlingRetry", v)} rows={4} />
        <MarkdownField label="Security / auth" required value={g.securityAuth} onChange={(v) => set("securityAuth", v)} rows={4} />
      </FormSection>
    </FormShell>
  );
}
