import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProfileForm } from "@/components/profile-form";

export default async function EditProfile({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const [{ id }, { error }] = await Promise.all([params, searchParams]);
  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
  if (!profile) notFound();
  const { data: links } = await supabase.from("profile_links").select("platform,url").eq("profile_id", id).order("position");
  return <main className="flex flex-col gap-6"><h1 className="text-3xl font-semibold tracking-tight">Edit profile</h1><ProfileForm profile={profile} links={links ?? []} error={error} /></main>;
}
