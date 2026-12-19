import { describe, expect, it } from "vitest";
import { anonymousSignInArgs, noBusinessRedirect } from "@/domain/demo";

describe("noBusinessRedirect", () => {
  it("sends a demo visitor whose demo was cleaned up back to sign-in", () => {
    expect(noBusinessRedirect(true)).toBe("/demo/expired");
  });
  it("sends a real owner without a business to onboarding", () => {
    expect(noBusinessRedirect(false)).toBe("/onboarding");
  });
});

describe("anonymousSignInArgs", () => {
  it("sends the CAPTCHA answer with the demo sign-in", () => {
    expect(anonymousSignInArgs("tok-123")).toEqual({ options: { captchaToken: "tok-123" } });
  });
  it("sends nothing extra when CAPTCHA is not set up", () => {
    expect(anonymousSignInArgs(null)).toBeUndefined();
  });
});
