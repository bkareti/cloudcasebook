import Link from "next/link";
import { Card, SectionTitle } from "@/components/ui";
import { collectVerifyMarkers } from "@/lib/content/schema";
import { exportBundle } from "@/lib/content/sync";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin" };

export default async function AdminDashboard() {
  const [clouds, impls, bundle] = await Promise.all([
    db().cloud.findMany({
      orderBy: { order: "asc" },
      select: { id: true, slug: true, name: true, status: true, _count: { select: { concepts: true, implementations: true, questions: true } } },
    }),
    db().implementation.findMany({
      select: { id: true, title: true, talkTrack: { select: { id: true } }, _count: { select: { integrations: true, decisions: true } } },
      orderBy: { title: "asc" },
    }),
    exportBundle(db()),
  ]);
  const incomplete = impls.filter((m) => m._count.integrations < 4 || m._count.decisions < 3 || !m.talkTrack);
  const markers = collectVerifyMarkers(bundle);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end gap-3">
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-slate-900">Content admin</h1>
          <p className="text-sm text-slate-600">Every save is validated with the same Zod schemas as seed and import.</p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          {(
            [
              ["/admin/concepts/new", "New concept"],
              ["/admin/implementations/new", "New implementation"],
              ["/admin/integrations/new", "New integration"],
              ["/admin/questions/new", "New question"],
            ] as const
          ).map(([href, label]) => (
            <Link key={href} href={href} className="px-3 py-1.5 rounded-lg bg-brand-600 text-white hover:bg-brand-700">
              + {label}
            </Link>
          ))}
        </div>
      </div>

      <section>
        <SectionTitle title="Clouds" />
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="p-3">Cloud</th>
                <th className="p-3">Status</th>
                <th className="p-3">Concepts</th>
                <th className="p-3">Implementations</th>
                <th className="p-3">Questions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {clouds.map((c) => (
                <tr key={c.id}>
                  <td className="p-3">
                    <Link className="text-brand-700 hover:underline" href={`/admin/clouds/${c.id}`}>
                      {c.name}
                    </Link>
                  </td>
                  <td className="p-3">{c.status}</td>
                  <td className="p-3">{c._count.concepts}</td>
                  <td className="p-3">{c._count.implementations}</td>
                  <td className="p-3">{c._count.questions}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </section>

      <section>
        <SectionTitle title="Completeness" subtitle="Implementations below the brief's minimums: 4 integrations, 3 decisions and a talk track." />
        <Card className="p-4">
          {incomplete.length ? (
            <ul className="space-y-1 text-sm">
              {incomplete.map((m) => (
                <li key={m.id}>
                  <Link className="text-brand-700 hover:underline" href={`/admin/implementations/${m.id}`}>
                    {m.title}
                  </Link>{" "}
                  <span className="text-slate-500">
                    · {m._count.integrations} integrations · {m._count.decisions} decisions · {m.talkTrack ? "talk track" : "no talk track"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-emerald-700">All implementations meet the minimums.</p>
          )}
        </Card>
      </section>

      <section>
        <SectionTitle title={`Open [verify] markers · ${markers.length}`} subtitle="Statements to confirm against current Salesforce documentation before relying on them." />
        <Card className="p-4 max-h-[28rem] overflow-y-auto">
          <ul className="space-y-2 text-sm">
            {markers.map((mk, i) => (
              <li key={i}>
                <div className="mono text-[11px] text-slate-400">{mk.where}</div>
                <div className="text-slate-700">…{mk.snippet}</div>
              </li>
            ))}
          </ul>
        </Card>
      </section>
    </div>
  );
}
