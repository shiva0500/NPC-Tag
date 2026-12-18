import { describe, it, expect } from "vitest";
import { extractToken } from "@/lib/card-token";
describe("extractToken", () => {
  const t = "AbC123_-xyz0987654321q";
  it("reads tokens from links", () => {
    expect(extractToken(`https://yourbrand.com/c/${t}`)).toBe(t);
    expect(extractToken(` https://yourbrand.com/c/${t}/?x=1 `)).toBe(t);
  });
  it("accepts a bare token", () => expect(extractToken(t)).toBe(t));
  it("rejects junk", () => {
    expect(extractToken("hello world")).toBeNull();
    expect(extractToken("https://evil.com/other")).toBeNull();
    expect(extractToken("")).toBeNull();
  });
});
