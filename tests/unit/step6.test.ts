import { describe, it, expect, vi, afterEach } from "vitest";
import { rateLimit } from "@/lib/rate-limit";
import { safeNext } from "@/lib/safe-next";
import { sendEmail, sendSms } from "@/lib/delivery";

afterEach(() => vi.unstubAllGlobals());

describe("rateLimit", () => {
  it("blocks after the limit and resets after the window", () => {
    const t = 1_000_000;
    expect([1, 2, 3].map(() => rateLimit("k1", 2, 1000, t))).toEqual([true, true, false]);
    expect(rateLimit("k1", 2, 1000, t + 1001)).toBe(true);
  });
});
describe("safeNext", () => {
  it("allows own card/dashboard paths only", () => {
    expect(safeNext("/c/AbCd1234efgh")).toBe("/c/AbCd1234efgh");
    expect(safeNext("/dashboard/connections")).toBe("/dashboard/connections");
    for (const bad of ["https://evil.com", "//evil.com", "/login", "/c/../x", undefined]) expect(safeNext(bad)).toBe("/dashboard");
  });
});
describe("providers", () => {
  it("sendEmail posts to Resend with an attachment", async () => {
    process.env.RESEND_API_KEY = "k"; process.env.EMAIL_FROM = "Card <c@x.co>";
    const f = vi.fn().mockResolvedValue({ ok: true }); vi.stubGlobal("fetch", f);
    await sendEmail({ to: "a@b.co", subject: "s", text: "t", attachment: { filename: "a.vcf", content: "QQ==" } });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(JSON.parse(init.body).attachments[0].filename).toBe("a.vcf");
  });
  it("sendSms posts form data to Twilio and throws on failure", async () => {
    process.env.TWILIO_ACCOUNT_SID = "AC1"; process.env.TWILIO_AUTH_TOKEN = "t"; process.env.TWILIO_FROM = "+15550001";
    const f = vi.fn().mockResolvedValue({ ok: false, status: 400 }); vi.stubGlobal("fetch", f);
    await expect(sendSms("+447700900123", "hi")).rejects.toThrow();
    expect(f.mock.calls[0][0]).toContain("/Accounts/AC1/Messages.json");
  });
});
