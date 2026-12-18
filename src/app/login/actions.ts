"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";

const fail = (msg: string) => redirect(`/login?error=${encodeURIComponent(msg)}`);
const nextOf = (fd: FormData) => safeNext(fd.get("next"));

export async function signIn(fd: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: String(fd.get("email")), password: String(fd.get("password")) });
  if (error) fail("Email or password is incorrect.");
  redirect(nextOf(fd));
}

export async function signUp(fd: FormData) {
  const password = String(fd.get("password"));
  if (password.length < 8) fail("Use at least 8 characters for your password.");
  const supabase = await createClient();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const { data, error } = await supabase.auth.signUp({
    email: String(fd.get("email")), password,
    options: { emailRedirectTo: `${site}/auth/callback`, data: { name: String(fd.get("name") ?? "") } },
  });
  if (error) fail(error.message);
  if (!data.session) redirect("/login?notice=" + encodeURIComponent("Check your email to confirm your account, then log in."));
  redirect(nextOf(fd));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
