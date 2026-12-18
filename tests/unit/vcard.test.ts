import { describe, it, expect } from "vitest";
import { buildVCard, vcardFilename } from "@/lib/vcard";
import { safeHttpUrl } from "@/lib/safe-url";
import { resolveCard } from "@/lib/cards";

describe("vCard", () => {
  const v = buildVCard({ display_name: "Shiva Doddi", company: "UEL; Ltd", phone: "+44 7700 900123", email: "a@b.co", job_title: "Student" });
  it("is a valid 3.0 envelope with CRLF", () => {
    expect(v.startsWith("BEGIN:VCARD\r\nVERSION:3.0\r\n")).toBe(true);
    expect(v.endsWith("END:VCARD\r\n")).toBe(true);
  });
  it("splits names and escapes special characters", () => {
    expect(v).toContain("N:Doddi;Shiva;;;");
    expect(v).toContain("ORG:UEL\\; Ltd");
  });
  it("folds long lines", () => {
    const long = buildVCard({ display_name: "A B", bio: "x".repeat(200) });
    expect(long.split("\r\n").every((l) => l.length <= 75)).toBe(true);
  });
  it("makes safe filenames", () => expect(vcardFilename("Shiva Doddi!")).toBe("shiva-doddi.vcf"));
});

describe("safeHttpUrl", () => {
  it("blocks dangerous schemes", () => {
    expect(safeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(safeHttpUrl("example.com")).toBe("https://example.com/");
  });
});

describe("resolveCard (demo mode)", () => {
  it("rejects malformed and unknown tokens", async () => {
    expect(await resolveCard("../etc/passwd")).toBeNull();
    expect(await resolveCard("nope1234")).toBeNull();
  });
  it("resolves demo tokens", async () => expect((await resolveCard("demo"))?.display_name).toBe("Shiva Doddi"));
});
