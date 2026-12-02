import { FollowUpList } from "@/components/FollowUpList";
import { Markdown } from "@/components/Markdown";
import { Card } from "@/components/ui";

interface Props {
  modelAnswer: string;
  keyPointsToHit: string[];
  redFlagAnswers: string[];
  followUps: { id: string; followUp: string; answer: string }[];
}

/** Model answer, key points, red flags and follow-ups. Shared by the question page and practice mode. */
export function AnswerBlock({ modelAnswer, keyPointsToHit, redFlagAnswers, followUps }: Props) {
  return (
    <div className="space-y-5">
      <Card className="p-5 md:p-6">
        <h2 className="text-base font-semibold text-slate-900 mb-3">Model answer</h2>
        <Markdown>{modelAnswer}</Markdown>
      </Card>
      <div className="grid md:grid-cols-2 gap-5">
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-emerald-800 mb-2">✔ Key points to hit</h3>
          <ul className="space-y-1.5">
            {keyPointsToHit.map((k, i) => (
              <li key={i}>
                <label className="flex gap-2 text-sm text-slate-700">
                  <input type="checkbox" className="mt-1 accent-emerald-600" />
                  <Markdown inline>{k}</Markdown>
                </label>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-rose-800 mb-2">✖ Red-flag answers</h3>
          <ul className="space-y-1.5">
            {redFlagAnswers.map((k, i) => (
              <li key={i} className="flex gap-2 text-sm text-slate-700">
                <span className="text-rose-500" aria-hidden="true">
                  ✖
                </span>
                <Markdown inline>{k}</Markdown>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      {followUps.length ? (
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-1">↪ Follow-ups</h3>
          <FollowUpList items={followUps} openFirst={false} />
        </Card>
      ) : null}
    </div>
  );
}
