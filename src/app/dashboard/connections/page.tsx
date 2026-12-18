import { createClient } from "@/lib/supabase/server";
import { removeConnection } from "./actions";
import type { PublicCard } from "@/lib/cards";

export default async function Connections() {
  const supabase = await createClient();
  const { data } = await supabase.from("saved_connections").select("id,snapshot,created_at").order("created_at", { ascending: false });
  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-3xl font-semibold tracking-tight">My Connections</h1>
      {!data?.length && <p style={{ color: "var(--muted)" }}>Contacts you save from tapped cards show up here.</p>}
      <ul className="flex flex-col gap-3">
        {data?.map((c) => {
          const s = c.snapshot as PublicCard;
          return (
            <li key={c.id} className="flex flex-col gap-2 rounded-2xl p-4" style={{ background: "var(--surface)" }}>
              <p className="text-lg font-semibold">{s.display_name}</p>
              <p style={{ color: "var(--muted)" }}>{[s.job_title, s.company].filter(Boolean).join(" at ")}</p>
              <p className="text-xs" style={{ color: "var(--muted)" }}>Saved {new Date(c.created_at).toLocaleDateString("en-GB")}</p>
              <div className="flex gap-4 text-sm">
                <a className="underline" href={`/dashboard/connections/${c.id}/vcard`}>Download contact</a>
                <form action={removeConnection.bind(null, c.id)}><button className="underline text-red-700">Remove</button></form>
              </div>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
