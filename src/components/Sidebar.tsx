import Link from "next/link";
import { NavLink } from "@/components/NavLink";
import { Logo, Wordmark } from "@/components/Logo";
import { getNavClouds } from "@/lib/queries";

const heading = "mt-5 mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-sky-300/80";

export function Sidebar() {
  return (
    <aside className="hidden md:flex w-64 shrink-0 flex-col bg-brand-900 text-slate-200 sticky top-0 h-screen">
      <Link href="/" className="flex items-center gap-3 px-5 h-[72px] border-b border-white/10">
        <Logo tone="dark" className="w-10 h-10" />
        <div className="flex flex-col gap-1">
          <Wordmark tone="dark" className="text-[18px]" />
          <div className="text-[11px] text-slate-400 leading-tight">Real-world cloud architecture, case by case</div>
        </div>
      </Link>
      <SidebarNav />
      <div className="px-5 py-3 border-t border-white/10 text-[11px] text-slate-400">Implementations are realistic composites.</div>
    </aside>
  );
}

/** The main navigation, shared by the desktop sidebar and the mobile menu drawer. */
export async function SidebarNav() {
  // The navigation must not take the whole page down if the database is briefly unreachable.
  const clouds = await getNavClouds().catch(() => []);
  return (
      <nav className="flex-1 overflow-y-auto px-3 py-4 text-sm" aria-label="Main">
        <NavLink href="/" exact>
          <HomeIcon />
          <span>Home</span>
        </NavLink>
        <div className={heading}>Clouds</div>
        {clouds
          .filter((c) => c.kind === "PRODUCT")
          .map((c) => (
            <CloudLink key={c.slug} slug={c.slug} name={c.name} planned={c.status === "PLANNED"} />
          ))}
        {clouds.some((c) => c.kind === "CORE") ? <div className={heading}>Salesforce Core</div> : null}
        {clouds
          .filter((c) => c.kind === "CORE")
          .map((c) => (
            <CloudLink key={c.slug} slug={c.slug} name={c.name} planned={c.status === "PLANNED"} />
          ))}
        <div className={heading}>Interview prep</div>
        <NavLink href="/interview" exact>
          Question bank
        </NavLink>
        <NavLink href="/interview/practice">Practice mode</NavLink>
        <div className={heading}>Admin</div>
        <NavLink href="/admin">
          <span className="flex-1">Content admin</span>
          <span aria-hidden="true">🔒</span>
        </NavLink>
      </nav>
  );
}

function CloudLink({ slug, name, planned }: { slug: string; name: string; planned: boolean }) {
  return (
    <NavLink href={`/clouds/${slug}`}>
      <span className="flex-1">{name}</span>
      {planned ? <span className="text-[10px] rounded-full bg-slate-100 text-slate-500 px-1.5">planned</span> : null}
    </NavLink>
  );
}

function HomeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d="M4 11.5 12 5l8 6.5" />
      <path d="M6 10v9a1 1 0 0 0 1 1h3.5v-5.5h3V20H17a1 1 0 0 0 1-1v-9" />
    </svg>
  );
}
