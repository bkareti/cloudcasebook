"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnswerBlock } from "@/components/AnswerBlock";
import { ConfidenceRater } from "@/components/ConfidenceRater";
import { Card, DifficultyChip, MustPrepareChip, TypeChip } from "@/components/ui";
import type { DifficultyValue, QuestionTypeValue } from "@/lib/enums";
import { confidenceOf, useProgress } from "@/lib/progress-store";

export interface PracticeQuestion {
  id: string;
  slug: string;
  question: string;
  type: QuestionTypeValue;
  difficulty: DifficultyValue;
  mustPrepare: boolean;
  cloudName: string;
  modelAnswer: string;
  keyPointsToHit: string[];
  redFlagAnswers: string[];
  followUps: { id: string; followUp: string; answer: string }[];
}

/** Answer hidden until revealed, then a 1–5 self-rating. Space reveals; ← and → navigate. */
export function PracticeSession({ questions }: { questions: PracticeQuestion[] }) {
  const store = useProgress();
  const [order, setOrder] = useState<number[]>(() => questions.map((_, i) => i));
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [ratings, setRatings] = useState<Record<string, number>>({});

  const done = index >= order.length;
  const current = done ? undefined : questions[order[index] ?? 0];

  const go = (next: number) => {
    setIndex(Math.max(0, Math.min(order.length, next)));
    setRevealed(false);
    window.scrollTo({ top: 0 });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName ?? "";
      if (/INPUT|TEXTAREA|SELECT|BUTTON/.test(tag)) return;
      if (e.code === "Space") {
        e.preventDefault();
        setRevealed(true);
      } else if (e.key === "ArrowRight") {
        setIndex((i) => Math.min(order.length, i + 1));
        setRevealed(false);
      } else if (e.key === "ArrowLeft") {
        setIndex((i) => Math.max(0, i - 1));
        setRevealed(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [order.length]);

  if (done || !current) {
    const values = Object.values(ratings);
    const avg = values.length ? (values.reduce((a, b) => a + b, 0) / values.length).toFixed(1) : "–";
    const revisit = questions.filter((q) => (ratings[q.id] ?? confidenceOf(store, "QUESTION", q.id) ?? 0) <= 2);
    return (
      <Card className="p-8 max-w-3xl mx-auto text-center">
        <div className="text-4xl" aria-hidden="true">
          🏁
        </div>
        <h1 className="text-xl font-bold text-slate-900 mt-2">Session complete</h1>
        <p className="text-slate-600 mt-1">
          {values.length} rated this session · average confidence <strong>{avg}</strong>/5
        </p>
        <p className="text-xs text-slate-500 mt-1">Ratings are saved in this browser.</p>
        {revisit.length ? (
          <div className="text-left mt-6">
            <div className="text-sm font-semibold text-slate-800 mb-2">Revisit these (rated 2 or lower, or unrated):</div>
            <ul className="space-y-1 text-sm">
              {revisit.map((q) => (
                <li key={q.id}>
                  <Link className="text-brand-700 hover:underline" href={`/interview/${q.slug}`}>
                    {q.question}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <button
          type="button"
          className="mt-6 text-sm font-medium px-4 py-2 rounded-lg bg-brand-600 text-white"
          onClick={() => {
            setRatings({});
            go(0);
          }}
        >
          Practise again
        </button>
      </Card>
    );
  }

  const pct = Math.round((index / order.length) * 100);
  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-3 text-sm text-slate-600">
        <span>
          Question <strong className="text-slate-900">{index + 1}</strong> of {order.length}
        </span>
        <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden" aria-hidden="true">
          <div className="h-full bg-brand-500" style={{ width: `${pct}%` }} />
        </div>
        <button
          type="button"
          className="text-xs text-slate-500 hover:text-brand-700 underline"
          onClick={() => {
            const shuffled = [...order];
            for (let i = shuffled.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
            }
            setOrder(shuffled);
            go(0);
          }}
        >
          Shuffle
        </button>
      </div>

      <Card className="p-6 md:p-8">
        <div className="flex items-center gap-1.5 flex-wrap mb-3">
          {current.mustPrepare ? <MustPrepareChip /> : null}
          <TypeChip type={current.type} />
          <DifficultyChip difficulty={current.difficulty} />
          <span className="text-xs text-slate-400 ml-1">{current.cloudName}</span>
        </div>
        <h1 className="text-xl md:text-2xl font-semibold text-slate-900" data-testid="practice-question">
          {current.question}
        </h1>
        {!revealed ? (
          <div className="mt-8 rounded-xl border-2 border-dashed border-slate-200 p-8 text-center" data-testid="answer-hidden">
            <p className="text-sm text-slate-500">Answer out loud first: structure, decisions, trade-offs. Then reveal.</p>
            <button type="button" className="mt-4 text-sm font-medium px-4 py-2 rounded-lg bg-slate-900 text-white hover:bg-slate-700" onClick={() => setRevealed(true)}>
              Reveal answer <span className="opacity-60 text-xs ml-1">(Space)</span>
            </button>
          </div>
        ) : null}
      </Card>

      {revealed ? (
        <div className="mt-5 space-y-5" data-testid="answer-revealed">
          <AnswerBlock modelAnswer={current.modelAnswer} keyPointsToHit={current.keyPointsToHit} redFlagAnswers={current.redFlagAnswers} followUps={current.followUps} />
          <Card className="p-5 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1">
              <div className="text-sm font-semibold text-slate-900">How confident are you?</div>
              <div className="text-xs text-slate-500">Saved in this browser.</div>
            </div>
            <ConfidenceRater
              key={current.id}
              entityType="QUESTION"
              entityId={current.id}
              compact
              onRated={(n) => setRatings((r) => ({ ...r, [current.id]: n }))}
            />
          </Card>
        </div>
      ) : null}

      <div className="flex justify-between mt-5">
        <button
          type="button"
          disabled={index === 0}
          className="text-sm px-3 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
          onClick={() => go(index - 1)}
        >
          ← Previous
        </button>
        <button
          type="button"
          className={`text-sm font-medium px-4 py-1.5 rounded-lg ${revealed ? "bg-brand-600 text-white" : "border border-slate-200 bg-white text-slate-600"}`}
          onClick={() => go(index + 1)}
        >
          {revealed ? "Next →" : "Skip →"}
        </button>
      </div>
    </div>
  );
}
