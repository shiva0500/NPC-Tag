/** Only allow http(s) URLs to be rendered as links (blocks javascript: etc.). */
export function safeHttpUrl(u?: string | null): string | null {
  if (!u) return null;
  try {
    const url = new URL(/^[a-z]+:/i.test(u) ? u : `https://${u}`);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}
