import { describe, it, expect } from "vitest";
import { classifyRecipient, buildMessage, hashValue } from "@/lib/delivery";

describe("classifyRecipient", () => {
  it("detects email (lowercased) and E.164 phones", () => {
    expect(classifyRecipient(" Bob@Example.COM ")).toEqual({ channel: "email", to: "bob@example.com" });
    expect(classifyRecipient("+44 7700 900-123")).toEqual({ channel: "sms", to: "+447700900123" });
  });
  it("rejects junk and numbers without country code", () => {
    for (const bad of ["", "hello", "07700900123", "a@b", "+0123456789"]) expect(classifyRecipient(bad)).toBeNull();
  });
});
describe("buildMessage", () => {
  const card = { display_name: "A <b>&", job_title: null, company: null, phone: null, email: null, website: null, bio: null, photo_url: null, links: [] };
  it("escapes HTML in the email body", () => {
    const m = buildMessage(card, "https://x.co/c/abc");
    expect(m.html).not.toContain("<b>");
    expect(m.html).toContain("&lt;b&gt;&amp;");
  });
});
describe("hashValue", () => it("is deterministic and hides the input", () => {
  expect(hashValue("a@b.co")).toBe(hashValue("a@b.co"));
  expect(hashValue("a@b.co")).not.toContain("a@b.co");
}));
