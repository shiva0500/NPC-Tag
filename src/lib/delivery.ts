import { createHash } from "node:crypto";
import type { PublicCard } from "./cards";

export const emailEnabled = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
export const smsEnabled = () => Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM);

/** Decide whether input is an email or an E.164 mobile number, and normalise it. */
export function classifyRecipient(input: string): { channel: "email" | "sms"; to: string } | null {
  const s = input.trim();
  if (s.includes("@")) {
    const e = s.toLowerCase();
    return e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? { channel: "email", to: e } : null;
  }
  const p = s.replace(/[\s().-]/g, "");
  return /^\+[1-9]\d{7,14}$/.test(p) ? { channel: "sms", to: p } : null;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function buildMessage(card: PublicCard, link: string) {
  const lines = [[card.job_title, card.company].filter(Boolean).join(" at "), card.phone, card.email, card.website].filter(Boolean) as string[];
  return {
    subject: `${card.display_name}’s contact details`,
    text: [card.display_name, ...lines, "", `Card: ${link}`, "", "Open the attached file to save them to your contacts."].join("\n"),
    html: `<p><strong>${esc(card.display_name)}</strong></p>${lines.map((l) => `<p>${esc(l)}</p>`).join("")}<p><a href="${esc(link)}">Open card</a></p><p>Open the attached file to save them to your contacts.</p>`,
    sms: `${card.display_name}’s contact card: ${link}`,
  };
}

/** One-way hash so limits work without storing the recipient's address, number or IP. */
export const hashValue = (v: string) => createHash("sha256").update(`${process.env.DELIVERY_HASH_SALT ?? "dev-salt"}:${v}`).digest("hex");

export async function sendEmail(o: { to: string; subject: string; text: string; html?: string; attachment?: { filename: string; content: string } }) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [o.to], subject: o.subject, text: o.text, html: o.html, attachments: o.attachment ? [o.attachment] : undefined }),
  });
  if (!res.ok) throw new Error(`email failed: ${res.status}`);
}

export async function sendSms(to: string, body: string) {
  const sid = process.env.TWILIO_ACCOUNT_SID!;
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: "POST",
    headers: { Authorization: "Basic " + btoa(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`), "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ To: to, From: process.env.TWILIO_FROM!, Body: body }),
  });
  if (!res.ok) throw new Error(`sms failed: ${res.status}`);
}
