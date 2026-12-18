import { describe, it, expect } from "vitest";
import { parseProfileForm, slugify } from "@/lib/profile-schema";

const fd = (o: Record<string, string>) => { const f = new FormData(); Object.entries(o).forEach(([k, v]) => f.set(k, v)); return f; };
const base = { title: "Freelance", display_name: "Shiva Doddi" };

describe("parseProfileForm", () => {
  it("requires label and name", () => {
    expect(parseProfileForm(fd({ display_name: "A" })).ok).toBe(false);
    expect(parseProfileForm(fd({ title: "A" })).ok).toBe(false);
  });
  it("defaults to private: only the name is public unless ticked", () => {
    const r = parseProfileForm(fd({ ...base, phone: "+44 7700 900123" }));
    expect(r.ok && r.data.public_fields).toEqual(["display_name"]);
  });
  it("honours show_ checkboxes and publish flag", () => {
    const r = parseProfileForm(fd({ ...base, show_email: "on", show_links: "on", is_published: "on", email: "a@b.co" }));
    expect(r.ok && r.data.public_fields).toEqual(["display_name", "email", "links"]);
    expect(r.ok && r.data.is_published).toBe(true);
  });
  it("rejects bad email, phone, and javascript: links", () => {
    expect(parseProfileForm(fd({ ...base, email: "nope" })).ok).toBe(false);
    expect(parseProfileForm(fd({ ...base, phone: "abc" })).ok).toBe(false);
    expect(parseProfileForm(fd({ ...base, link_platform_0: "X", link_url_0: "javascript:alert(1)" })).ok).toBe(false);
  });
  it("normalises website and keeps valid links in order", () => {
    const r = parseProfileForm(fd({ ...base, website: "example.com", link_platform_0: "LinkedIn", link_url_0: "linkedin.com/in/x" }));
    expect(r.ok && r.data.website).toBe("https://example.com/");
    expect(r.ok && r.data.links[0].url).toBe("https://linkedin.com/in/x");
  });
});
describe("slugify", () => it("is url safe", () => expect(slugify(" My Profile! ")).toBe("my-profile")));
