import { randomBytes } from "node:crypto";
const n = Number(process.argv[2] ?? 1);
const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://yourbrand.com";
for (let i = 0; i < n; i++) {
  const token = randomBytes(16).toString("base64url"); // 22 chars, 128-bit
  console.log(`${token}\t${base}/c/${token}`);
}
