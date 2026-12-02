"use client";

import { deleteQuestionAction, saveQuestionAction } from "@/app/admin/actions";
import { CheckboxField, FollowUpsField, FormSection, LinesField, MarkdownField, NumberField, SelectField, TagsField, TextField } from "@/components/admin/fields";
import { FormShell, useEntityForm } from "@/components/admin/EntityForm";
import type { QuestionContent } from "@/lib/content/schema";
import { DIFFICULTIES, DIFFICULTY_LABEL, QUESTION_TYPES, QUESTION_TYPE_LABEL } from "@/lib/enums";

export interface QuestionFormState {
  cloudSlug: string;
  question: QuestionContent;
}

interface Options {
  clouds: { slug: string; name: string }[];
  implementations: { slug: string; title: string; cloudSlug: string }[];
  concepts: { slug: string; title: string; cloudSlug: string }[];
}

export function QuestionForm({ id, initial, options }: { id: string | null; initial: QuestionFormState; options: Options }) {
  const f = useEntityForm(initial, (data) => saveQuestionAction({ id, ...data }));
  const q = f.data.question;
  const set = <K extends keyof QuestionContent>(k: K, v: QuestionContent[K]) => f.setData((d) => ({ ...d, question: { ...d.question, [k]: v } }));
  const impls = options.implementations.filter((m) => m.cloudSlug === f.data.cloudSlug);
  const concepts = options.concepts.filter((c) => c.cloudSlug === f.data.cloudSlug);
  const completeFollowUps = q.followUps.filter((x) => x.followUp.trim() && x.answer.trim()).length;

  return (
    <FormShell
      title={id ? `Edit question ${q.slug.toUpperCase()}` : "New interview question"}
      errors={f.errors}
      pending={f.pending}
      blocked={f.blocked}
      saveLabel="Save question"
      onSave={() => f.submit(completeFollowUps < 2 ? ["Add at least two follow-ups, each with an answer."] : [])}
      onDelete={id ? () => deleteQuestionAction(id) : undefined}
      afterDeleteHref="/admin/questions"
      payloadPreview={{ id, ...f.data }}
    >
      <FormSection title="Classification">
        <SelectField
          label="Cloud"
          required
          value={f.data.cloudSlug}
          options={options.clouds.map((c) => [c.slug, c.name] as const)}
          onChange={(v) => f.setData((d) => ({ ...d, cloudSlug: v, question: { ...d.question, implementation: null, concept: null } }))}
        />
        <TextField label="Slug" required value={q.slug} onChange={(v) => set("slug", v)} hint="for example sc-q26" />
        <SelectField label="Type" required value={q.type} options={QUESTION_TYPES.map((t) => [t, QUESTION_TYPE_LABEL[t]] as const)} onChange={(v) => set("type", v)} />
        <SelectField label="Difficulty" required value={q.difficulty} options={DIFFICULTIES.map((x) => [x, DIFFICULTY_LABEL[x]] as const)} onChange={(v) => set("difficulty", v)} />
        <SelectField
          label="Implementation (optional)"
          value={q.implementation ?? ""}
          options={[["", "None"] as const, ...impls.map((m) => [m.slug, m.title] as const)]}
          onChange={(v) => set("implementation", v || null)}
        />
        <SelectField
          label="Concept (optional)"
          value={q.concept ?? ""}
          options={[["", "None"] as const, ...concepts.map((c) => [c.slug, c.title] as const)]}
          onChange={(v) => set("concept", v || null)}
        />
        <NumberField label="Order" value={q.order} onChange={(v) => set("order", v)} />
        <CheckboxField label="★ Must-prepare" checked={q.mustPrepare} onChange={(v) => set("mustPrepare", v)} />
      </FormSection>
      <FormSection title="Question and answer">
        <TextField label="Question" required wide value={q.question} onChange={(v) => set("question", v)} />
        <TextField label="One-line summary" wide value={q.summary} onChange={(v) => set("summary", v)} />
        <MarkdownField label="Model answer" required value={q.modelAnswer} onChange={(v) => set("modelAnswer", v)} rows={12} />
        <LinesField label="Key points to hit" required value={q.keyPointsToHit} onChange={(v) => set("keyPointsToHit", v)} />
        <LinesField label="Red-flag answers" required value={q.redFlagAnswers} onChange={(v) => set("redFlagAnswers", v)} />
        <FollowUpsField min={2} value={q.followUps} onChange={(v) => set("followUps", v)} />
        <TagsField value={q.tags} onChange={(v) => set("tags", v)} />
      </FormSection>
    </FormShell>
  );
}
