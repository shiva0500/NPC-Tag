import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { setPublished, deleteProfile } from "./actions";
import { CardsSection } from "@/components/cards-section";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const { error, notice } = await searchParams;
  const supabase = await createClient();
  const { data: profiles } = await supabase.from("profiles").select("id,title,display_name,job_title,is_published").order("created_at");
  const { data: cards } = await supabase.from("nfc_cards").select("id,card_token,status,selected_profile_id").order("created_at");
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const { data: events } = await supabase.from("analytics_events").select("card_id,event_type").gte("created_at", since).limit(5000);
  const stats: Record<string, { views: number; saves: number }> = {};
  for (const e of events ?? []) {
    const s = (stats[e.card_id] ??= { views: 0, saves: 0 });
    if (e.event_type === "view") s.views++; else s.saves++;
  }
  return (
    <main className="flex flex-col gap-8">
      {error && <p role="alert" className="rounded-xl bg-red-100 p-3 text-red-900">{error}</p>}
      {notice && <p role="status" className="rounded-xl bg-green-100 p-3 text-green-900">{notice}</p>}
      <CardsSection cards={cards ?? []} profiles={profiles ?? []} stats={stats} />
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold tracking-tight">Profiles</h2>
        <Link href="/dashboard/profiles/new" className="rounded-xl px-4 py-3 font-medium text-white" style={{ background: "var(--accent)" }}>New profile</Link>
      </div>
      {!profiles?.length && <p style={{ color: "var(--muted)" }}>No profiles yet. Create one, publish it, and it can be shown on your card.</p>}
      <ul className="flex flex-col gap-3">
        {profiles?.map((p) => (
          <li key={p.id} className="flex flex-col gap-3 rounded-2xl p-4" style={{ background: "var(--surface)" }}>
            <div>
              <p className="text-lg font-semibold">{p.title}</p>
              <p style={{ color: "var(--muted)" }}>{p.display_name}{p.job_title ? ` · ${p.job_title}` : ""}</p>
              <p className="mt-1 text-sm">{p.is_published ? "Published" : "Draft — not visible on any card"}</p>
            </div>
            <div className="flex flex-wrap gap-4 text-sm">
              <Link className="underline" href={`/dashboard/profiles/${p.id}`}>Edit</Link>
              <form action={setPublished.bind(null, p.id, !p.is_published)}><button className="underline">{p.is_published ? "Unpublish" : "Publish"}</button></form>
              <form action={deleteProfile.bind(null, p.id)}><button className="underline text-red-700">Delete</button></form>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
