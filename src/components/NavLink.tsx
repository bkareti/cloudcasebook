"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function NavLink({ href, children, exact = false }: { href: string; children: ReactNode; exact?: boolean }) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors ${active ? "bg-white/10 text-white font-medium shadow-[inset_3px_0_0_#38bdf8]" : "text-slate-300 hover:bg-white/5 hover:text-white"}`}
    >
      {children}
    </Link>
  );
}
