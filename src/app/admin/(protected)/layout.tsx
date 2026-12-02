import Link from "next/link";
import type { ReactNode } from "react";
import { logout } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/session";

const NAV = [
  ["/admin", "Dashboard"],
  ["/admin/clouds", "Clouds"],
  ["/admin/concepts", "Concepts"],
  ["/admin/implementations", "Implementations"],
  ["/admin/integrations", "Integrations"],
  ["/admin/questions", "Questions"],
  ["/admin/tags", "Tags"],
  ["/admin/transfer", "Export / Import"],
] as const;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  // The proxy already gates /admin; this re-check covers direct server rendering paths.
  await requireAdmin();
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-6 pb-3 border-b border-slate-200">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 mr-2">Admin</span>
        {NAV.map(([href, label]) => (
          <Link key={href} href={href} className="text-sm px-2.5 py-1 rounded-lg text-slate-600 hover:bg-white hover:text-brand-700">
            {label}
          </Link>
        ))}
        <span className="flex-1" />
        <span className="text-xs rounded-full bg-emerald-50 text-emerald-700 px-2 py-0.5 font-semibold">🔒 Signed in</span>
        <form action={logout}>
          <button type="submit" className="text-sm px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:border-rose-300">
            Sign out
          </button>
        </form>
      </div>
      {children}
    </div>
  );
}
