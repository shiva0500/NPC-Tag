import QRCode from "qrcode";
import { createClient } from "@/lib/supabase/server";
import { cardUrl } from "@/lib/card-token";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { data: card } = await supabase.from("nfc_cards").select("card_token").eq("id", id).maybeSingle(); // RLS: own cards only
  if (!card) return new Response("Not found", { status: 404 });
  const svg = await QRCode.toString(cardUrl(card.card_token), { type: "svg", margin: 2, errorCorrectionLevel: "M" });
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "private, no-store" } });
}
