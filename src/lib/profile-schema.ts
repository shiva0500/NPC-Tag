import { safeHttpUrl } from "./safe-url";

export const OPTIONAL_FIELDS = ["job_title", "company", "phone", "email", "website", "bio", "links"] as const;
export const MAX_LINKS = 5;

export type ProfileInput = {
  title: string; display_name: string;
  job_title: string | null; company: string | null; phone: string | null;
  email: string | null; website: string | null; bio: string | null;
  public_fields: string[]; is_published: boolean;
  links: { platform: string; url: string }[];
};
export type ParseResult = { ok: true; data: ProfileInput } | { ok: false; error: string };

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const opt = (fd: FormData, k: string) => str(fd, k) || null;

export function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "profile";
}

export function parseProfileForm(fd: FormData): ParseResult {
  const title = str(fd, "title"), display_name = str(fd, "display_name");
  if (!title) return { ok: false, error: "Give this profile a private label, like “Freelance”." };
  if (title.length > 60) return { ok: false, error: "Label must be 60 characters or fewer." };
  if (!display_name) return { ok: false, error: "Enter the name people will see on the card." };
  if (display_name.length > 80) return { ok: false, error: "Name must be 80 characters or fewer." };

  const email = opt(fd, "email");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Enter a valid email address." };
  const phone = opt(fd, "phone");
  if (phone && !/^[+\d\s()-]{5,25}$/.test(phone)) return { ok: false, error: "Phone can only contain digits, spaces, + ( ) and -." };
  const bio = opt(fd, "bio");
  if (bio && bio.length > 280) return { ok: false, error: "Bio must be 280 characters or fewer." };

  let website: string | null = null;
  const rawSite = opt(fd, "website");
  if (rawSite) {
    website = safeHttpUrl(rawSite);
    if (!website) return { ok: false, error: "Website must be a valid http(s) address." };
  }

  const links: { platform: string; url: string }[] = [];
  for (let i = 0; i < MAX_LINKS; i++) {
    const platform = str(fd, `link_platform_${i}`), rawUrl = str(fd, `link_url_${i}`);
    if (!platform && !rawUrl) continue;
    const url = safeHttpUrl(rawUrl);
    if (!platform || !url) return { ok: false, error: `Link ${i + 1} needs a name and a valid http(s) address.` };
    links.push({ platform: platform.slice(0, 30), url });
  }

  const public_fields = ["display_name", ...OPTIONAL_FIELDS.filter((f) => fd.get(`show_${f}`) === "on")];
  return {
    ok: true,
    data: { title, display_name, job_title: opt(fd, "job_title"), company: opt(fd, "company"), phone, email, website, bio,
      public_fields, is_published: fd.get("is_published") === "on", links },
  };
}
