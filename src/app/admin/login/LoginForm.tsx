"use client";

import { useActionState } from "react";
import { login } from "@/app/admin/actions";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(login, {});
  return (
    <form action={action} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <input type="hidden" name="next" value={next} />
      <label className="block text-sm">
        <span className="block text-xs font-semibold text-slate-600 mb-1">Password</span>
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          autoFocus
          className="w-full rounded-lg border border-slate-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-200"
        />
      </label>
      {state.error ? (
        <p role="alert" className="text-sm text-rose-700">
          {state.error}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className="w-full text-sm font-medium px-4 py-2 rounded-lg bg-brand-600 text-white disabled:opacity-50">
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
