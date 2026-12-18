import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { cardUrl } from "@/lib/card-token";
import { createCards, setStatus } from "./actions";

export default async function Admin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: me } = await supabase.from("users").select("is_admin").eq("id", user.id).maybeSingle();
  if (!me?.is_admin) redirect("/dashboard");
  const { data: cards } = await supabase.from("nfc_cards").select("id,card_token,status,owner:users(email)").order("created_at", { ascending: false }).limit(200);
  const unassigned = (cards ?? []).filter((c) => !c.owner && c.status === "inactive");
  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-3xl font-semibold tracking-tight">Card inventory</h1>
      <form action={createCards} className="flex gap-2">
        <input name="count" type="number" min={1} max={200} defaultValue={10} aria-label="How many cards" className="min-h-12 w-28 rounded-xl border border-black/10 px-3" style={{ background: "var(--surface)", color: "var(--ink)" }} />
        <button className="min-h-12 rounded-xl px-4 font-medium text-white" style={{ background: "var(--accent)" }}>Generate cards</button>
      </form>
      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">Links to write onto blank tags ({unassigned.length})</h2>
        <textarea readOnly rows={Math.min(10, Math.max(3, unassigned.length))} aria-label="Unassigned card links" className="w-full rounded-xl p-3 font-mono text-sm" style={{ background: "var(--surface)", color: "var(--ink)" }} value={unassigned.map((c) => cardUrl(c.card_token)).join("\n")} />
        <p className="text-sm" style={{ color: "var(--muted)" }}>Write one link per tag with NFC Tools. Owners add the card by pasting the same link.</p>
      </section>
      <ul className="flex flex-col gap-2">
        {(cards ?? []).map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-3 rounded-xl p-3 text-sm" style={{ background: "var(--surface)" }}>
            <span>…{c.card_token.slice(-6)} · {c.status} · {(c.owner as unknown as { email: string } | null)?.email ?? "unassigned"}</span>
            <span className="flex gap-3">
              {c.status !== "active" && <form action={setStatus.bind(null, c.id, "active")}><button className="underline">Activate</button></form>}
              {c.status !== "inactive" && <form action={setStatus.bind(null, c.id, "inactive")}><button className="underline">Deactivate</button></form>}
              {c.status !== "lost" && <form action={setStatus.bind(null, c.id, "lost")}><button className="underline text-red-700">Mark lost</button></form>}
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}
