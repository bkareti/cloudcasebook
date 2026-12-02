"use client";

import Link from "next/link";
import { deleteImplementationAction, saveImplementationAction } from "@/app/admin/actions";
import {
  CheckboxField,
  FormSection,
  inputClass,
  Label,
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
import type { DataEntityContent, DecisionContent, ImplementationContent } from "@/lib/content/schema";
import { ENTITY_KINDS, ENTITY_KIND_LABEL, PATTERN_INFO, type IntegrationPatternValue } from "@/lib/enums";

export type ImplementationCore = Omit<ImplementationContent, "integrations">;

export interface ImplementationFormState {
  cloudSlug: string;
  implementation: ImplementationCore;
}

const emptyEntity = (): DataEntityContent => ({ objectName: "", kind: "STANDARD", keyFields: [], relationships: "", purpose: "" });
const emptyDecision = (): DecisionContent => ({ title: "", context: "", decision: "", optionsConsidered: [], chosenOption: "", rationale: "", tradeoffs: "" });

export function ImplementationForm({
  id,
  initial,
  clouds,
  integrations,
}: {
  id: string | null;
  initial: ImplementationFormState;
  clouds: { slug: string; name: string }[];
  integrations: { id: string; name: string; pattern: IntegrationPatternValue }[];
}) {
  const f = useEntityForm(initial, (data) => saveImplementationAction({ id, ...data }));
  const m = f.data.implementation;
  const set = <K extends keyof ImplementationCore>(k: K, v: ImplementationCore[K]) =>
    f.setData((d) => ({ ...d, implementation: { ...d.implementation, [k]: v } }));
  const setEntity = (i: number, patch: Partial<DataEntityContent>) => set("dataEntities", m.dataEntities.map((e, j) => (j === i ? { ...e, ...patch } : e)));
  const setDecision = (i: number, patch: Partial<DecisionContent>) => set("decisions", m.decisions.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  const talkTrack = m.talkTrack;
  const completeness = [
    integrations.length < 4 ? `${integrations.length}/4 integrations` : null,
    m.decisions.length < 3 ? `${m.decisions.length}/3 decisions` : null,
    !talkTrack ? "no talk track" : null,
  ].filter(Boolean);

  return (
    <FormShell
      title={id ? `Edit implementation: ${m.title || "untitled"}` : "New implementation"}
      subtitle="Drafts can be saved incomplete. The brief's minimums (4 integrations, 3 decisions, a talk track) are reported, and check:content enforces them for committed content."
      errors={f.errors}
      pending={f.pending}
      blocked={f.blocked}
      saveLabel="Save implementation"
      onSave={() => f.submit()}
      onDelete={id ? () => deleteImplementationAction(id) : undefined}
      afterDeleteHref="/admin/implementations"
      payloadPreview={{ id, ...f.data }}
    >
      {completeness.length ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Incomplete: {completeness.join(" · ")}</div>
      ) : null}
      <FormSection title="Basics">
        <SelectField label="Cloud" required value={f.data.cloudSlug} options={clouds.map((c) => [c.slug, c.name] as const)} onChange={(v) => f.setData((d) => ({ ...d, cloudSlug: v }))} />
        <TextField
          label="Title"
          required
          value={m.title}
          onChange={(v) => {
            set("title", v);
            if (!id) set("slug", slugify(v));
          }}
        />
        <TextField label="Slug" required value={m.slug} onChange={(v) => set("slug", v)} />
        <TextField label="Industry" required value={m.industry} onChange={(v) => set("industry", v)} />
        <NumberField label="Order" value={m.order} onChange={(v) => set("order", v)} />
        <CheckboxField label="Realistic composite (not a real customer)" checked={m.isComposite} onChange={(v) => set("isComposite", v)} />
        <TextField label="One-line summary" required wide value={m.summary} onChange={(v) => set("summary", v)} />
        <TextField label="Scale (illustrative design parameters)" required wide value={m.scale} onChange={(v) => set("scale", v)} />
        <TagsField value={m.tags} onChange={(v) => set("tags", v)} />
      </FormSection>

      <FormSection title="Problem and solution">
        <MarkdownField label="Problem statement" required value={m.problemStatement} onChange={(v) => set("problemStatement", v)} />
        <MarkdownField label="Business context" required value={m.businessContext} onChange={(v) => set("businessContext", v)} />
        <MarkdownField label="Solution" required value={m.solution} onChange={(v) => set("solution", v)} />
        <MarkdownField label="Security and sharing" required value={m.securityAndSharing} onChange={(v) => set("securityAndSharing", v)} />
        <MarkdownField label="LDV and performance" required value={m.ldvAndPerformance} onChange={(v) => set("ldvAndPerformance", v)} />
        <MarkdownField label="Governance and DevOps" required value={m.governanceAndDevOps} onChange={(v) => set("governanceAndDevOps", v)} />
        <MarkdownField label="Outcomes and metrics" required value={m.outcomesMetrics} onChange={(v) => set("outcomesMetrics", v)} />
        <MarkdownField label="Lessons learned" required value={m.lessonsLearned} onChange={(v) => set("lessonsLearned", v)} />
      </FormSection>

      <FormSection title="Diagrams">
        <MermaidField name="landscape" label="System landscape (Mermaid)" required value={m.landscapeDiagramMermaid} onChange={(v) => set("landscapeDiagramMermaid", v)} onValidity={f.onValidity} />
        <MermaidField name="dataModel" label="Data model ERD (Mermaid)" required value={m.dataModelDiagramMermaid} onChange={(v) => set("dataModelDiagramMermaid", v)} onValidity={f.onValidity} />
      </FormSection>

      <FormSection title="Data entities">
        <div className="md:col-span-2 space-y-3">
          {m.dataEntities.map((e, i) => (
            <div key={`${i}-${m.dataEntities.length}`} className="rounded-lg border border-slate-200 p-3 grid md:grid-cols-2 gap-3 bg-slate-50/50">
              <TextField label="Object name" required value={e.objectName} onChange={(v) => setEntity(i, { objectName: v })} />
              <SelectField label="Kind" value={e.kind} options={ENTITY_KINDS.map((k) => [k, ENTITY_KIND_LABEL[k]] as const)} onChange={(v) => setEntity(i, { kind: v })} />
              <LinesField label="Key fields" value={e.keyFields} onChange={(v) => setEntity(i, { keyFields: v })} rows={3} />
              <TextField label="Relationships" required wide value={e.relationships} onChange={(v) => setEntity(i, { relationships: v })} />
              <TextField label="Purpose" required wide value={e.purpose} onChange={(v) => setEntity(i, { purpose: v })} />
              <button type="button" className="text-xs text-rose-700 hover:underline justify-self-start" onClick={() => set("dataEntities", m.dataEntities.filter((_, j) => j !== i))}>
                Remove entity
              </button>
            </div>
          ))}
          <button type="button" className="text-xs font-medium text-brand-700 hover:underline" onClick={() => set("dataEntities", [...m.dataEntities, emptyEntity()])}>
            + Add data entity
          </button>
        </div>
      </FormSection>

      <FormSection title="Architecture decisions" description="At least 3. The chosen option must be one of the options considered.">
        <div className="md:col-span-2 space-y-3">
          {m.decisions.map((x, i) => (
            <div key={`${i}-${m.decisions.length}`} className="rounded-lg border border-slate-200 p-3 grid md:grid-cols-2 gap-3 bg-slate-50/50">
              <TextField label="Title" required value={x.title} onChange={(v) => setDecision(i, { title: v })} />
              <TextField label="Decision (question)" required value={x.decision} onChange={(v) => setDecision(i, { decision: v })} />
              <TextField label="Context" required wide value={x.context} onChange={(v) => setDecision(i, { context: v })} />
              <LinesField label="Options considered" required value={x.optionsConsidered} onChange={(v) => setDecision(i, { optionsConsidered: v })} rows={3} />
              <Label label="Chosen option" required wide>
                <select className={inputClass} value={x.chosenOption} onChange={(ev) => setDecision(i, { chosenOption: ev.target.value })} aria-label="Chosen option">
                  <option value="">Select…</option>
                  {x.optionsConsidered.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </Label>
              <MarkdownField label="Rationale" required value={x.rationale} onChange={(v) => setDecision(i, { rationale: v })} rows={4} />
              <MarkdownField label="Trade-offs" required value={x.tradeoffs} onChange={(v) => setDecision(i, { tradeoffs: v })} rows={4} />
              <button type="button" className="text-xs text-rose-700 hover:underline justify-self-start" onClick={() => set("decisions", m.decisions.filter((_, j) => j !== i))}>
                Remove decision
              </button>
            </div>
          ))}
          <button type="button" className="text-xs font-medium text-brand-700 hover:underline" onClick={() => set("decisions", [...m.decisions, emptyDecision()])}>
            + Add decision
          </button>
        </div>
      </FormSection>

      <FormSection title="Interview talk track">
        <CheckboxField
          label="Include a talk track"
          checked={Boolean(m.talkTrack)}
          onChange={(on) => set("talkTrack", on ? { twoMinutePitch: "", starStory: "", whatIdDoDifferently: "" } : null)}
        />
        {talkTrack ? (
          <>
            <MarkdownField label="Two-minute pitch" required value={talkTrack.twoMinutePitch} onChange={(v) => set("talkTrack", { ...talkTrack, twoMinutePitch: v })} />
            <MarkdownField label="STAR story" required value={talkTrack.starStory} onChange={(v) => set("talkTrack", { ...talkTrack, starStory: v })} />
            <MarkdownField label="What I'd do differently" required value={talkTrack.whatIdDoDifferently} onChange={(v) => set("talkTrack", { ...talkTrack, whatIdDoDifferently: v })} />
          </>
        ) : null}
      </FormSection>

      <FormSection title="Integrations" description="Managed in their own form so each can be edited and justified individually.">
        <div className="md:col-span-2 space-y-2 text-sm">
          {id ? (
            <>
              {integrations.length ? (
                <ul className="space-y-1">
                  {integrations.map((g) => (
                    <li key={g.id}>
                      <Link className="text-brand-700 hover:underline" href={`/admin/integrations/${g.id}`}>
                        {g.name}
                      </Link>{" "}
                      <span className="text-xs text-slate-500">({PATTERN_INFO[g.pattern].label})</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-slate-500">No integrations yet.</p>
              )}
              <Link className="text-xs font-medium text-brand-700 hover:underline" href={`/admin/integrations/new?implementationId=${id}`}>
                + Add integration
              </Link>
            </>
          ) : (
            <p className="text-slate-500">Save the implementation first, then add integrations.</p>
          )}
        </div>
      </FormSection>
    </FormShell>
  );
}
