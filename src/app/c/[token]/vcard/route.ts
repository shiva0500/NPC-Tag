import { after } from "next/server";
import { resolveCard, recordEvent } from "@/lib/cards";
import { cardToVCard } from "@/lib/card-vcard";
import { vcardFilename } from "@/lib/vcard";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const card = await resolveCard(token);
  if (!card) return new Response("Card unavailable", { status: 404 });
  after(() => recordEvent(token, "vcard"));
  return new Response(cardToVCard(card), {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": `attachment; filename="${vcardFilename(card.display_name)}"`,
      "Cache-Control": "no-store",
    },
  });
}
