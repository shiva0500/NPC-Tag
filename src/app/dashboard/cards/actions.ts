"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { extractToken } from "@/lib/card-token";

async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}
const go = (kind: "error" | "notice", msg: string) => redirect(`/dashboard?${kind}=${encodeURIComponent(msg)}`);

export async function claimCard(fd: FormData) {
  const { supabase } = await requireUser();
  const token = extractToken(String(fd.get("card") ?? ""));
  if (!token) go("error", "Paste the full card link or activation code.");
  const { data, error } = await supabase.rpc("claim_card", { p_token: token });
  if (error || !data) go("error", "That card can’t be added. It may already belong to someone, or the code is wrong.");
  revalidatePath("/dashboard");
  go("notice", "Card added. Choose which profile it shows.");
}

export async function selectProfile(cardId: string, fd: FormData) {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("set_selected_profile", { p_card_id: cardId, p_profile_id: String(fd.get("profile_id")) });
  if (error) go("error", "Couldn’t switch profile.");
  revalidatePath("/dashboard");
  go("notice", "Card now shows the selected profile.");
}

export async function setCardActive(cardId: string, active: boolean) {
  const { supabase } = await requireUser();
  await supabase.rpc("set_card_active", { p_card_id: cardId, p_active: active });
  revalidatePath("/dashboard");
}

export async function reportLost(cardId: string) {
  const { supabase } = await requireUser();
  await supabase.rpc("report_card_lost", { p_card_id: cardId });
  revalidatePath("/dashboard");
  go("notice", "Card disabled. Taps now show “not available”.");
}
