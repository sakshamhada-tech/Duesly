import { describe, it, expect } from "vitest";
import { normalizeIndianPhone, waNumber } from "@/domain/phone";

describe("normalizeIndianPhone", () => {
  for (const input of ["9876543210", "098765 43210", "+91-98765-43210", "91 9876543210"]) {
    it(`normalises ${input}`, () => expect(normalizeIndianPhone(input)).toBe("+919876543210"));
  }
  for (const input of ["", "12345", "abcdefghij"]) {
    it(`rejects ${JSON.stringify(input)}`, () => expect(normalizeIndianPhone(input)).toBeNull());
  }
  it("waNumber strips the plus", () => expect(waNumber("+919876543210")).toBe("919876543210"));
});
