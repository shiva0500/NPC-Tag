import type { PublicCard } from "./cards";
import { buildVCard } from "./vcard";
import { safeHttpUrl } from "./safe-url";

export function cardToVCard(card: PublicCard): string {
  return buildVCard({
    ...card,
    website: safeHttpUrl(card.website),
    links: (card.links ?? []).flatMap((l) => { const u = safeHttpUrl(l.url); return u ? [{ ...l, url: u }] : []; }),
  });
}
