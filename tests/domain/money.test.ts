import { describe, it, expect } from "vitest";
import { formatINR, parseRupeesToPaise } from "@/domain/money";

describe("money", () => {
  it("formats whole rupees", () => expect(formatINR(150000)).toBe("₹1,500"));
  it("uses Indian grouping", () => expect(formatINR(12500000)).toBe("₹1,25,000"));
  it("shows paise only when non-zero", () => expect(formatINR(150050)).toBe("₹1,500.50"));
  it("parses with commas", () => expect(parseRupeesToPaise("1,500")).toBe(150000));
  it("parses decimals", () => expect(parseRupeesToPaise("1500.5")).toBe(150050));
  it("rejects text", () => expect(parseRupeesToPaise("abc")).toBeNull());
  it("rejects negatives", () => expect(parseRupeesToPaise("-5")).toBeNull());
});
