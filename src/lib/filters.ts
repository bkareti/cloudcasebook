import { DIFFICULTIES, QUESTION_TYPES, type DifficultyValue, type QuestionTypeValue } from "@/lib/enums";

export type SearchParams = Record<string, string | string[] | undefined>;

export interface QuestionFilters {
  cloud: string | null;
  tag: string | null;
  types: QuestionTypeValue[];
  difficulties: DifficultyValue[];
  mustPrepare: boolean;
  text: string;
}

const list = (v: string | string[] | undefined): string[] =>
  (Array.isArray(v) ? v : v ? [v] : []).flatMap((s) => s.split(",")).map((s) => s.trim()).filter(Boolean);

const first = (v: string | string[] | undefined): string | null => (Array.isArray(v) ? (v[0] ?? null) : (v ?? null));

export function parseQuestionFilters(sp: SearchParams): QuestionFilters {
  return {
    cloud: first(sp.cloud),
    tag: first(sp.tag),
    types: list(sp.type).filter((t): t is QuestionTypeValue => (QUESTION_TYPES as readonly string[]).includes(t)),
    difficulties: list(sp.difficulty).filter((d): d is DifficultyValue => (DIFFICULTIES as readonly string[]).includes(d)),
    mustPrepare: first(sp.must) === "1",
    text: (first(sp.q) ?? "").slice(0, 100),
  };
}

export function filtersToQuery(f: QuestionFilters): string {
  const p = new URLSearchParams();
  if (f.cloud) p.set("cloud", f.cloud);
  if (f.tag) p.set("tag", f.tag);
  if (f.types.length) p.set("type", f.types.join(","));
  if (f.difficulties.length) p.set("difficulty", f.difficulties.join(","));
  if (f.mustPrepare) p.set("must", "1");
  if (f.text) p.set("q", f.text);
  const s = p.toString();
  return s ? `?${s}` : "";
}
