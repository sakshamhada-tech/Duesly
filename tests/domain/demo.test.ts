import { describe, expect, it } from "vitest";
import { noBusinessRedirect } from "@/domain/demo";

describe("noBusinessRedirect", () => {
  it("sends a demo visitor whose demo was cleaned up back to sign-in", () => {
    expect(noBusinessRedirect(true)).toBe("/login?error=demoExpired");
  });
  it("sends a real owner without a business to onboarding", () => {
    expect(noBusinessRedirect(false)).toBe("/onboarding");
  });
});
