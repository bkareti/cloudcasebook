import { Markdown } from "@/components/Markdown";

export function FollowUpList({ items, openFirst = true }: { items: { id?: string; followUp: string; answer: string }[]; openFirst?: boolean }) {
  return (
    <div className="divide-y divide-slate-100">
      {items.map((f, i) => (
        <details key={f.id ?? i} className="py-3" open={openFirst && i === 0}>
          <summary className="flex items-start gap-2 text-sm font-medium text-slate-800">
            <span className="chev transition text-slate-400 mt-0.5" aria-hidden="true">
              ▸
            </span>
            <span>{f.followUp}</span>
          </summary>
          <div className="mt-2 pl-5 text-sm">
            <Markdown>{f.answer}</Markdown>
          </div>
        </details>
      ))}
    </div>
  );
}
