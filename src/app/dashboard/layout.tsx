import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { signOut } from "../login/actions";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured())
    return <main className="mx-auto max-w-md p-6"><h1 className="text-2xl font-semibold">Connect Supabase first</h1><p className="mt-2" style={{ color: "var(--muted)" }}>Add your Supabase URL and anon key to .env.local, then restart the dev server.</p></main>;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: me } = await supabase.from("users").select("is_admin").eq("id", user.id).maybeSingle();
  return (
    <div className="mx-auto max-w-2xl p-6">
      <header className="mb-8 flex items-center justify-between gap-4">
        <nav className="flex gap-4"><Link href="/dashboard" className="font-semibold">Your cards</Link><Link href="/dashboard/connections" className="underline">Connections</Link><Link href="/dashboard/connections" className="underline">Connections</Link>{me?.is_admin && <Link href="/dashboard/admin" className="underline">Admin</Link>}</nav>
        <form action={signOut}><button className="text-sm underline" style={{ color: "var(--muted)" }}>Log out ({user.email})</button></form>
      </header>
      {children}
    </div>
  );
}
