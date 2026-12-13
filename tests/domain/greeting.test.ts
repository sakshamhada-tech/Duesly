import { describe, expect, it } from "vitest";
import { greetingFor } from "@/lib/greeting";

describe("greetingFor", () => {
  it("says good morning from 5 to 11", () => {
    expect(greetingFor(5)).toBe("morning");
    expect(greetingFor(11)).toBe("morning");
  });
  it("says good afternoon from 12 to 16", () => {
    expect(greetingFor(12)).toBe("afternoon");
    expect(greetingFor(16)).toBe("afternoon");
  });
  it("says good evening otherwise", () => {
    expect(greetingFor(17)).toBe("evening");
    expect(greetingFor(0)).toBe("evening");
    expect(greetingFor(4)).toBe("evening");
  });
});
