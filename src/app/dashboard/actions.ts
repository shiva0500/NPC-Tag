"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { parseProfileForm, slugify } from "@/lib/profile-schema";

async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

export async function saveProfile(id: string | null, fd: FormData) {
  const { supabase, user } = await requireUser();
  const back = id ? `/dashboard/profiles/${id}` : "/dashboard/profiles/new";
  const fail = (m: string) => redirect(`${back}?error=${encodeURIComponent(m)}`);

  const parsed = parseProfileForm(fd);
  if (!parsed.ok) fail(parsed.error);
  else {
    const { links, ...fields } = parsed.data;
    let profileId = id;
    if (id) {
      const { error } = await supabase.from("profiles").update({ ...fields, updated_at: new Date().toISOString() }).eq("id", id);
      if (error) fail("Couldn’t save this profile. Try again.");
    } else {
      const slug = `${slugify(fields.title)}-${crypto.randomUUID().slice(0, 6)}`;
      const { data, error } = await supabase.from("profiles").insert({ ...fields, user_id: user.id, slug }).select("id").single();
      if (error || !data) fail("Couldn’t create this profile. Try again.");
      else profileId = data.id;
    }
    await supabase.from("profile_links").delete().eq("profile_id", profileId!);
    if (links.length)
      await supabase.from("profile_links").insert(links.map((l, i) => ({ profile_id: profileId, platform: l.platform, url: l.url, position: i })));
    revalidatePath("/dashboard");
    redirect("/dashboard");
  }
}

export async function setPublished(id: string, publish: boolean) {
  const { supabase } = await requireUser();
  await supabase.from("profiles").update({ is_published: publish }).eq("id", id);
  revalidatePath("/dashboard");
}

export async function deleteProfile(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("profiles").delete().eq("id", id);
  revalidatePath("/dashboard");
}
