export type VCardInput = {
  display_name: string;
  job_title?: string | null;
  company?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  bio?: string | null;
  links?: { platform: string; url: string }[];
};

const esc = (v: string) =>
  v.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");

// RFC 6350 asks for lines <= 75 octets; fold with CRLF + space.
function fold(line: string): string {
  if (line.length <= 74) return line;
  const parts = [line.slice(0, 74)];
  for (let i = 74; i < line.length; i += 73) parts.push(" " + line.slice(i, i + 73));
  return parts.join("\r\n");
}

export function buildVCard(p: VCardInput): string {
  const name = p.display_name.trim();
  const i = name.lastIndexOf(" ");
  const [given, family] = i > 0 ? [name.slice(0, i), name.slice(i + 1)] : [name, ""];
  const lines = ["BEGIN:VCARD", "VERSION:3.0", `N:${esc(family)};${esc(given)};;;`, `FN:${esc(name)}`];
  if (p.company) lines.push(`ORG:${esc(p.company)}`);
  if (p.job_title) lines.push(`TITLE:${esc(p.job_title)}`);
  if (p.phone) lines.push(`TEL;TYPE=CELL:${esc(p.phone)}`);
  if (p.email) lines.push(`EMAIL;TYPE=INTERNET:${esc(p.email)}`);
  if (p.website) lines.push(`URL:${p.website}`);
  for (const l of p.links ?? []) lines.push(`URL;TYPE=${esc(l.platform)}:${l.url}`);
  if (p.bio) lines.push(`NOTE:${esc(p.bio)}`);
  lines.push("END:VCARD");
  return lines.map(fold).join("\r\n") + "\r\n";
}

export const vcardFilename = (name: string) =>
  (name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "contact") + ".vcf";
