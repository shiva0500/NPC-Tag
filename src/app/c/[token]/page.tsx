import { notFound } from "next/navigation";
import { after } from "next/server";
import type { Metadata } from "next";
import { resolveCard, recordEvent } from "@/lib/cards";
import { safeHttpUrl } from "@/lib/safe-url";
import { emailEnabled, smsEnabled } from "@/lib/delivery";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { sendContact, saveConnection } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

const btn = "flex min-h-12 items-center justify-center rounded-xl px-4 font-medium";
const surface = { background: "var(--surface)", color: "var(--ink)" };
const field = "min-h-12 flex-1 rounded-xl border border-black/10 px-3";

export default async function CardPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ sent?: string; saved?: string; error?: string }> }) {
  const [{ token }, sp] = await Promise.all([params, searchParams]);
  const card = await resolveCard(token);
  if (!card) notFound();
  after(() => recordEvent(token, "view"));
  const site = safeHttpUrl(card.website);
  const initials = card.display_name.split(" ").map((w) => w[0]).slice(0, 2).join("");
  const canEmail = emailEnabled(), canSms = smsEnabled(), canSave = isSupabaseConfigured();

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col gap-6 p-6">
      {sp.error && <p role="alert" className="rounded-xl bg-red-100 p-3 text-red-900">{sp.error}</p>}
      {sp.sent && <p role="status" className="rounded-xl bg-green-100 p-3 text-green-900">Sent. Check your {sp.sent === "sms" ? "messages" : "inbox"}.</p>}
      {sp.saved && <p role="status" className="rounded-xl bg-green-100 p-3 text-green-900">Saved to My Connections.</p>}
      <header className="flex flex-col items-start gap-3 pt-4">
        {card.photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={card.photo_url} alt="" className="size-24 rounded-full object-cover" />
        ) : (
          <div className="grid size-24 place-items-center rounded-full text-3xl font-semibold text-white" style={{ background: "var(--accent)" }}>{initials}</div>
        )}
        <h1 className="text-4xl font-semibold leading-tight tracking-tight">{card.display_name}</h1>
        {(card.job_title || card.company) && <p style={{ color: "var(--muted)" }}>{[card.job_title, card.company].filter(Boolean).join(" at ")}</p>}
        {card.bio && <p className="max-w-[60ch] leading-relaxed">{card.bio}</p>}
      </header>

      <nav className="flex flex-col gap-3" aria-label="Contact actions">
        <a href={`/c/${token}/vcard`} className={`${btn} text-white`} style={{ background: "var(--accent)" }}>Save to phone contacts</a>
        {card.phone && <a href={`tel:${card.phone.replace(/[^+\d]/g, "")}`} className={btn} style={surface}>Call {card.phone}</a>}
        {card.email && <a href={`mailto:${card.email}`} className={btn} style={surface}>Email {card.email}</a>}
        {site && <a href={site} rel="noopener noreferrer" className={btn} style={surface}>Visit website</a>}
      </nav>

      {(canEmail || canSms || canSave) && (
        <section className="flex flex-col gap-3" aria-label="Keep this contact">
          <h2 className="font-semibold">Keep this contact</h2>
          {canEmail && (
            <form action={sendContact.bind(null, token, "email")} className="flex gap-2">
              <input name="recipient" type="email" required autoComplete="email" aria-label="Your email" placeholder="Your email" className={field} style={surface} />
              <button className="min-h-12 rounded-xl px-4 font-medium" style={surface}>Email me</button>
            </form>
          )}
          {canSms && (
            <form action={sendContact.bind(null, token, "sms")} className="flex gap-2">
              <input name="recipient" type="tel" required autoComplete="tel" aria-label="Your mobile number" placeholder="+44…" className={field} style={surface} />
              <button className="min-h-12 rounded-xl px-4 font-medium" style={surface}>Text me</button>
            </form>
          )}
          {(canEmail || canSms) && <p className="text-xs" style={{ color: "var(--muted)" }}>Used once to send this contact. We don’t store it.</p>}
          {canSave && <form action={saveConnection.bind(null, token)}><button className={`${btn} w-full`} style={surface}>Save to My Connections</button></form>}
        </section>
      )}

      {card.links.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {card.links.map((l) => {
            const href = safeHttpUrl(l.url);
            return href ? <li key={l.url}><a href={href} rel="noopener noreferrer" className="rounded-full px-4 py-2 text-sm" style={surface}>{l.platform}</a></li> : null;
          })}
        </ul>
      )}
    </main>
  );
}
