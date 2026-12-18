import Link from "next/link";
import { saveProfile } from "@/app/dashboard/actions";
import { MAX_LINKS } from "@/lib/profile-schema";

type P = { id?: string; title?: string; display_name?: string; job_title?: string | null; company?: string | null; phone?: string | null;
  email?: string | null; website?: string | null; bio?: string | null; public_fields?: string[]; is_published?: boolean };
type L = { platform: string; url: string };

const input = "min-h-12 w-full rounded-xl border border-black/10 px-3";
const surface = { background: "var(--surface)", color: "var(--ink)" };

function Field({ name, label, value, type = "text", showable = true, checked }: { name: string; label: string; value?: string | null; type?: string; showable?: boolean; checked: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} defaultValue={value ?? ""} className={input} style={surface} />
      {showable && <label className="flex items-center gap-2 text-sm" style={{ color: "var(--muted)" }}><input type="checkbox" name={`show_${name}`} defaultChecked={checked} className="size-5" />Show on card</label>}
    </div>
  );
}

export function ProfileForm({ profile = {}, links = [], error }: { profile?: P; links?: L[]; error?: string }) {
  const shown = new Set(profile.public_fields ?? ["job_title", "company"]);
  return (
    <form action={saveProfile.bind(null, profile.id ?? null)} className="flex flex-col gap-5">
      {error && <p role="alert" className="rounded-xl bg-red-100 p-3 text-red-900">{error}</p>}
      <Field name="title" label="Private label (only you see this)" value={profile.title} showable={false} checked />
      <Field name="display_name" label="Name on the card" value={profile.display_name} showable={false} checked />
      <Field name="job_title" label="Job title" value={profile.job_title} checked={shown.has("job_title")} />
      <Field name="company" label="Company" value={profile.company} checked={shown.has("company")} />
      <Field name="phone" label="Phone" type="tel" value={profile.phone} checked={shown.has("phone")} />
      <Field name="email" label="Email" type="email" value={profile.email} checked={shown.has("email")} />
      <Field name="website" label="Website" value={profile.website} checked={shown.has("website")} />
      <div className="flex flex-col gap-1">
        <label htmlFor="bio">Short bio (280 characters max)</label>
        <textarea id="bio" name="bio" rows={3} maxLength={280} defaultValue={profile.bio ?? ""} className="w-full rounded-xl border border-black/10 p-3" style={surface} />
        <label className="flex items-center gap-2 text-sm" style={{ color: "var(--muted)" }}><input type="checkbox" name="show_bio" defaultChecked={shown.has("bio")} className="size-5" />Show on card</label>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1">Social links</legend>
        {Array.from({ length: MAX_LINKS }, (_, i) => (
          <div key={i} className="flex gap-2">
            <input name={`link_platform_${i}`} aria-label={`Link ${i + 1} name`} placeholder="LinkedIn" defaultValue={links[i]?.platform ?? ""} className={`${input} w-1/3`} style={surface} />
            <input name={`link_url_${i}`} aria-label={`Link ${i + 1} address`} placeholder="https://…" defaultValue={links[i]?.url ?? ""} className={input} style={surface} />
          </div>
        ))}
        <label className="flex items-center gap-2 text-sm" style={{ color: "var(--muted)" }}><input type="checkbox" name="show_links" defaultChecked={shown.has("links")} className="size-5" />Show links on card</label>
      </fieldset>
      <label className="flex items-center gap-2 font-medium"><input type="checkbox" name="is_published" defaultChecked={profile.is_published} className="size-5" />Published (cards can show this profile)</label>
      <div className="flex gap-3">
        <button className="min-h-12 flex-1 rounded-xl font-medium text-white" style={{ background: "var(--accent)" }}>Save profile</button>
        <Link href="/dashboard" className="flex min-h-12 items-center rounded-xl px-4" style={surface}>Cancel</Link>
      </div>
    </form>
  );
}
