"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase.from("users").select("is_admin").eq("id", user.id).maybeSingle();
  if (!data?.is_admin) redirect("/dashboard");
  return supabase;
}

export async function createCards(fd: FormData) {
  const supabase = await requireAdmin();
  const n = Math.min(200, Math.max(1, Math.floor(Number(fd.get("count")) || 1)));
  await supabase.from("nfc_cards").insert(Array.from({ length: n }, () => ({ status: "inactive" })));
  revalidatePath("/dashboard/admin");
}

export async function setStatus(cardId: string, status: "inactive" | "active" | "lost") {
  const supabase = await requireAdmin();
  await supabase.from("nfc_cards").update({ status }).eq("id", cardId);
  revalidatePath("/dashboard/admin");
}
