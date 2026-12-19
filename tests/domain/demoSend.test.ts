import { describe, expect, it } from "vitest";
import { reminderPhone } from "@/domain/demoSend";

describe("reminderPhone", () => {
  it("uses the member's number in a real business", () => {
    expect(reminderPhone({ isDemo: false, demoPhoneE164: null }, "+919812345678")).toBe("+919812345678");
  });
  it("uses the visitor's own number in a demo", () => {
    expect(reminderPhone({ isDemo: true, demoPhoneE164: "+919876543210" }, "+919000000001")).toBe("+919876543210");
  });
  it("uses no number in a demo until the visitor gives theirs", () => {
    expect(reminderPhone({ isDemo: true, demoPhoneE164: null }, "+919000000001")).toBeNull();
  });
});
