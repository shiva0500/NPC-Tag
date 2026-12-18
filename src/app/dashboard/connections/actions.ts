"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
export async function removeConnection(id: string) {
  const supabase = await createClient();
  await supabase.from("saved_connections").delete().eq("id", id);
  revalidatePath("/dashboard/connections");
}
