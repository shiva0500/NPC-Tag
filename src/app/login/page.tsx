import { signIn, signUp } from "./actions";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";

const input = "min-h-12 w-full rounded-xl border border-black/10 px-3";
const surface = { background: "var(--surface)", color: "var(--ink)" };

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string; next?: string }> }) {
  const { error, notice, next } = await searchParams;
  if (!isSupabaseConfigured())
    return <main className="mx-auto max-w-sm p-6"><h1 className="text-2xl font-semibold">Connect Supabase first</h1><p className="mt-2" style={{ color: "var(--muted)" }}>Add your Supabase URL and anon key to .env.local, then restart the dev server.</p></main>;
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 p-6">
      <h1 className="text-3xl font-semibold tracking-tight">Log in to manage your card</h1>
      {error && <p role="alert" className="rounded-xl bg-red-100 p-3 text-red-900">{error}</p>}
      {notice && <p role="status" className="rounded-xl bg-green-100 p-3 text-green-900">{notice}</p>}
      <form className="flex flex-col gap-3">
        <input type="hidden" name="next" value={safeNext(next)} />
        <label className="flex flex-col gap-1">Email<input name="email" type="email" required autoComplete="email" className={input} style={surface} /></label>
        <label className="flex flex-col gap-1">Password<input name="password" type="password" required minLength={8} autoComplete="current-password" className={input} style={surface} /></label>
        <label className="flex flex-col gap-1">Name (new accounts)<input name="name" autoComplete="name" className={input} style={surface} /></label>
        <button formAction={signIn} className="min-h-12 rounded-xl font-medium text-white" style={{ background: "var(--accent)" }}>Log in</button>
        <button formAction={signUp} className="min-h-12 rounded-xl font-medium" style={surface}>Create account</button>
      </form>
    </main>
  );
}
