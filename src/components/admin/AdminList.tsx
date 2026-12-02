import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui";

export interface AdminListRow {
  id: string;
  href: string;
  cells: ReactNode[];
}

export function AdminList({ title, newHref, newLabel, columns, rows }: { title: string; newHref?: string; newLabel?: string; columns: string[]; rows: AdminListRow[] }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold text-slate-900 flex-1">{title}</h1>
        {newHref ? (
          <Link href={newHref} className="text-sm font-medium px-3 py-1.5 rounded-lg bg-brand-600 text-white hover:bg-brand-700">
            + {newLabel ?? "New"}
          </Link>
        ) : null}
      </div>
      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-600">
            <tr>
              {columns.map((c) => (
                <th key={c} className="p-3">
                  {c}
                </th>
              ))}
              <th className="p-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.id} className="align-top hover:bg-slate-50">
                {r.cells.map((cell, i) => (
                  <td key={i} className="p-3">
                    {cell}
                  </td>
                ))}
                <td className="p-3 text-right">
                  <Link className="text-brand-700 hover:underline" href={r.href}>
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
            {!rows.length ? (
              <tr>
                <td className="p-6 text-center text-slate-500" colSpan={columns.length + 1}>
                  Nothing here yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
