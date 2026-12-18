import { createClient } from "@supabase/supabase-js";

export type PublicCard = {
  display_name: string;
  job_title: string | null;
  company: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  bio: string | null;
  photo_url: string | null;
  links: { platform: string; url: string }[];
};

const DEMO: Record<string, PublicCard> = {
  demo: {
    display_name: "Shiva Doddi", job_title: "MSc AI Student", company: "University of East London",
    phone: "+44 7700 900123", email: "hello@example.com", website: "https://example.com",
    bio: "Personal profile. Same card, different identity — switch it from the dashboard.",
    photo_url: null, links: [{ platform: "LinkedIn", url: "https://linkedin.com" }],
  },
  "demo-freelance": {
    display_name: "Shiva Doddi", job_title: "Freelance Filmmaker", company: "Studio Luffy",
    phone: "+44 7700 900123", email: "studio@example.com", website: "https://example.com/studio",
    bio: "Cinematic mobile filmmaking for brands and events.", photo_url: null,
    links: [{ platform: "Instagram", url: "https://instagram.com" }],
  },
};

const TOKEN_RE = /^[A-Za-z0-9_-]{4,64}$/;

/** Resolve a card token to the profile it currently shows. Returns null if invalid/inactive/unpublished. */
export async function resolveCard(token: string): Promise<PublicCard | null> {
  if (!TOKEN_RE.test(token)) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return DEMO[token] ?? null; // demo mode
  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await supabase.rpc("get_public_card", { p_token: token });
  if (error || !data) return null;
  return { ...(data as PublicCard), links: (data as PublicCard).links ?? [] };
}

/** Best-effort analytics; never blocks or breaks a card view. */
export async function recordEvent(token: string, type: "view" | "vcard" | "delivery") {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !TOKEN_RE.test(token)) return;
  try { await createClient(url, key, { auth: { persistSession: false } }).rpc("record_event", { p_token: token, p_type: type }); } catch { /* ignore */ }
}

/** Atomically checks delivery limits (10/card/hr, 3/recipient/day, 5/ip/hr) and records the attempt. Fails closed. */
export async function allowDelivery(token: string, channel: "email" | "sms", recipientHash: string, ipHash: string): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return true; // demo mode
  if (!TOKEN_RE.test(token)) return false;
  const { data, error } = await createClient(url, key, { auth: { persistSession: false } })
    .rpc("allow_delivery", { p_token: token, p_channel: channel, p_recipient_hash: recipientHash, p_ip_hash: ipHash });
  return !error && data === true;
}
