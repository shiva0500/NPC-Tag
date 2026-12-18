/** Accepts a full card link (…/c/<token>) or a bare token and returns the token, or null. */
export function extractToken(input: string): string | null {
  const s = input.trim();
  const fromUrl = s.match(/\/c\/([A-Za-z0-9_-]{4,64})(?:[/?#]|$)/);
  if (fromUrl) return fromUrl[1];
  return /^[A-Za-z0-9_-]{16,64}$/.test(s) ? s : null;
}
export const cardUrl = (token: string) => `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/c/${token}`;
