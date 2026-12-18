import { createClient } from "@/lib/supabase/server";
import { cardToVCard } from "@/lib/card-vcard";
import { vcardFilename } from "@/lib/vcard";
import type { PublicCard } from "@/lib/cards";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("saved_connections").select("snapshot").eq("id", id).maybeSingle(); // RLS: own rows only
  if (!data) return new Response("Not found", { status: 404 });
  const s = data.snapshot as PublicCard;
  return new Response(cardToVCard({ ...s, links: s.links ?? [] }), {
    headers: { "Content-Type": "text/vcard; charset=utf-8", "Content-Disposition": `attachment; filename="${vcardFilename(s.display_name)}"`, "Cache-Control": "private, no-store" },
  });
}
