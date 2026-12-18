"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { resolveCard, recordEvent, allowDelivery } from "@/lib/cards";
import { cardToVCard } from "@/lib/card-vcard";
import { vcardFilename } from "@/lib/vcard";
import { cardUrl } from "@/lib/card-token";
import { emailEnabled, smsEnabled, classifyRecipient, buildMessage, hashValue, sendEmail, sendSms } from "@/lib/delivery";
import { createClient } from "@/lib/supabase/server";

const enc = encodeURIComponent;

export async function sendContact(token: string, channel: "email" | "sms", fd: FormData) {
  const back = (q: string): never => redirect(`/c/${token}?${q}`);
  const card = await resolveCard(token);
  if (!card) back(`error=${enc("This card isn’t available.")}`);
  const r = classifyRecipient(String(fd.get("recipient") ?? ""));
  const enabled = channel === "email" ? emailEnabled() : smsEnabled();
  if (!enabled || !r || r.channel !== channel)
    back(`error=${enc(channel === "email" ? "Enter a valid email address." : "Enter your number with country code, like +447700900123.")}`);

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (!(await allowDelivery(token, channel, hashValue(r!.to), hashValue(ip))))
    back(`error=${enc("Too many requests. Try again later.")}`);

  const c = card!, msg = buildMessage(c, cardUrl(token));
  try {
    if (channel === "email")
      await sendEmail({ to: r!.to, subject: msg.subject, text: msg.text, html: msg.html,
        attachment: { filename: vcardFilename(c.display_name), content: Buffer.from(cardToVCard(c)).toString("base64") } });
    else await sendSms(r!.to, msg.sms);
  } catch {
    back(`error=${enc("Couldn’t send right now. Try again.")}`);
  }
  await recordEvent(token, "delivery");
  back(`sent=${channel}`);
}

export async function saveConnection(token: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${enc(`/c/${token}`)}&notice=${enc("Log in or create an account to save this contact.")}`);
  const { data } = await supabase.rpc("save_connection", { p_token: token });
  redirect(`/c/${token}?${data ? "saved=1" : `error=${enc("Couldn’t save this contact.")}`}`);
}
