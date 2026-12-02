import { LoginForm } from "@/app/admin/login/LoginForm";
import { Logo } from "@/components/Logo";

export const metadata = { title: "Admin sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "/admin";
  return (
    <div className="max-w-sm mx-auto mt-12">
      <div className="flex items-center gap-3 mb-6">
        <Logo className="w-10 h-10" />
        <div>
          <h1 className="text-xl font-bold text-slate-900">Admin sign in</h1>
          <p className="text-sm text-slate-500">Content editing and progress saving</p>
        </div>
      </div>
      <LoginForm next={next} />
    </div>
  );
}
