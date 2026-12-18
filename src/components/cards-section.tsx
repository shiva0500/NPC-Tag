import { claimCard, selectProfile, setCardActive, reportLost } from "@/app/dashboard/cards/actions";

type Card = { id: string; card_token: string; status: "inactive" | "active" | "lost"; selected_profile_id: string | null };
type Profile = { id: string; title: string; is_published: boolean };
const surface = { background: "var(--surface)", color: "var(--ink)" };
const label = { active: "Active", inactive: "Paused", lost: "Lost — disabled" } as const;

export function CardsSection({ cards, profiles, stats }: { cards: Card[]; profiles: Profile[]; stats: Record<string, { views: number; saves: number }> }) {
  return (
    <section className="flex flex-col gap-4" aria-labelledby="cards-h">
      <h2 id="cards-h" className="text-2xl font-semibold tracking-tight">Cards</h2>
      {cards.length === 0 && <p style={{ color: "var(--muted)" }}>No cards yet. Add one with the link or code that came with it.</p>}
      <ul className="flex flex-col gap-3">
        {cards.map((c) => {
          const shown = profiles.find((p) => p.id === c.selected_profile_id);
          return (
            <li key={c.id} className="flex flex-col gap-3 rounded-2xl p-4" style={surface}>
              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold">Card ending {c.card_token.slice(-4)}</p>
                <p className="text-sm">{label[c.status]}</p>
              </div>
              <p className="text-sm" style={{ color: "var(--muted)" }}>Last 30 days: {stats[c.id]?.views ?? 0} views · {stats[c.id]?.saves ?? 0} contact saves or sends</p>
              {c.status !== "lost" && (
                <form action={selectProfile.bind(null, c.id)} className="flex gap-2">
                  <select name="profile_id" defaultValue={c.selected_profile_id ?? ""} aria-label="Profile shown on this card" className="min-h-12 flex-1 rounded-xl border border-black/10 px-3" style={surface}>
                    {!c.selected_profile_id && <option value="" disabled>Choose a profile…</option>}
                    {profiles.map((p) => <option key={p.id} value={p.id}>{p.title}{p.is_published ? "" : " (draft)"}</option>)}
                  </select>
                  <button className="min-h-12 rounded-xl px-4 font-medium text-white" style={{ background: "var(--accent)" }}>Switch</button>
                </form>
              )}
              {c.status === "active" && shown && !shown.is_published && <p role="status" className="text-sm text-amber-700">“{shown.title}” is a draft, so taps show “not available”. Publish it first.</p>}
              {c.status === "active" && !c.selected_profile_id && <p role="status" className="text-sm text-amber-700">Pick a profile so this card has something to show.</p>}
              {c.status !== "lost" && (
                <div className="flex flex-wrap gap-4 text-sm">
                  <a className="underline" href={`/dashboard/cards/${c.id}/qr`} target="_blank" rel="noopener">QR code</a>
                  <form action={setCardActive.bind(null, c.id, c.status !== "active")}><button className="underline">{c.status === "active" ? "Pause card" : "Resume card"}</button></form>
                  <form action={reportLost.bind(null, c.id)}><button className="underline text-red-700">Report lost</button></form>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <form action={claimCard} className="flex gap-2">
        <input name="card" required aria-label="Card link or activation code" placeholder="Paste card link or code" className="min-h-12 flex-1 rounded-xl border border-black/10 px-3" style={surface} />
        <button className="min-h-12 rounded-xl px-4 font-medium" style={surface}>Add card</button>
      </form>
    </section>
  );
}
