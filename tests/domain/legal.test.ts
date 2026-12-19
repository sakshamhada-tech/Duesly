import { describe, expect, it } from "vitest";
import { legalBackLink, safeNextPath, TERMS_VERSION } from "@/lib/legal";

describe("legalBackLink", () => {
  it("returns to Settings when opened from Settings", () => {
    expect(legalBackLink("settings")).toEqual({ href: "/settings", label: "settings" });
  });
  it("returns to the agreement step when opened from it", () => {
    expect(legalBackLink("agree")).toEqual({ href: "/agree", label: "back" });
  });
  it("goes to the front page otherwise, ignoring anything unknown", () => {
    expect(legalBackLink(undefined)).toEqual({ href: "/", label: "home" });
    expect(legalBackLink("https://evil.example")).toEqual({ href: "/", label: "home" });
  });
});

describe("safeNextPath", () => {
  it("keeps same-site paths", () => expect(safeNextPath("/members")).toBe("/members"));
  it("refuses other sites and odd values", () => {
    for (const bad of ["//evil.example", "https://evil.example", "", undefined, "members", "/\\evil.example"]) {
      expect(safeNextPath(bad)).toBe("/home");
    }
  });
});

describe("TERMS_VERSION", () => {
  it("is a date", () => expect(TERMS_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}$/));
});

describe("LEGAL", () => {
  // Placeholders must never reach the live Terms and Privacy pages.
  it("has the operator, city, contact email and grievance officer filled in", async () => {
    const { LEGAL } = await import("@/lib/legal");
    for (const [k, v] of Object.entries(LEGAL)) expect(v, k).not.toMatch(/\[|\]/);
    expect(LEGAL.email).toMatch(/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i);
  });
});
