import { describe, it, expect } from "vitest";
import { todayIST, planEndDate, addDays, daysBetween, formatDateIN } from "@/domain/dates";

describe("todayIST", () => {
  it("19:00Z previous day is next IST day", () =>
    expect(todayIST(new Date("2026-12-11T19:00:00Z"))).toBe("2026-12-12"));
  it("18:29Z is still same IST day", () =>
    expect(todayIST(new Date("2026-12-12T18:29:00Z"))).toBe("2026-12-12"));
  it("18:31Z rolls to next IST day", () =>
    expect(todayIST(new Date("2026-12-12T18:31:00Z"))).toBe("2026-12-13"));
});

describe("planEndDate", () => {
  it("1 month from 15 Dec", () => expect(planEndDate("2026-12-15", 1, "month")).toBe("2027-01-14"));
  it("1 month from 31 Jan", () => expect(planEndDate("2027-01-31", 1, "month")).toBe("2027-02-27"));
  it("3 months from 30 Nov", () => expect(planEndDate("2026-11-30", 3, "month")).toBe("2027-02-27"));
  it("1 year from 29 Feb", () => expect(planEndDate("2028-02-29", 1, "year")).toBe("2029-02-27"));
  it("60 days", () => expect(planEndDate("2026-12-12", 60, "day")).toBe("2027-02-09"));
  it("1 week", () => expect(planEndDate("2026-12-12", 1, "week")).toBe("2026-12-18"));
  it("is independent of the machine timezone", () => {
    const original = process.env.TZ;
    try {
      for (const tz of ["Pacific/Kiritimati", "America/Sao_Paulo", "America/Los_Angeles", "UTC"]) {
        process.env.TZ = tz;
        expect(planEndDate("2027-01-31", 1, "month")).toBe("2027-02-27");
        expect(planEndDate("2026-10-01", 30, "day")).toBe("2026-10-30");
        expect(planEndDate("2026-12-12", 1, "week")).toBe("2026-12-18");
        expect(addDays("2026-10-31", 1)).toBe("2026-11-01");
        expect(daysBetween("2026-10-01", "2026-11-01")).toBe(31);
      }
    } finally {
      if (original === undefined) delete process.env.TZ;
      else process.env.TZ = original;
    }
  });
});

describe("daysBetween / formatDateIN", () => {
  it("counts days", () => expect(daysBetween("2026-12-12", "2026-12-15")).toBe(3));
  it("formats dd Mon yyyy", () => expect(formatDateIN("2026-12-05")).toBe("05 Dec 2026"));
  it("writes Hindi and Kannada dates day, month, year with spaces", () => {
    expect(formatDateIN("2026-12-05", "hi")).toBe("05 दिस॰ 2026");
    expect(formatDateIN("2026-12-05", "kn")).toBe("05 ಡಿಸೆಂ 2026");
  });
});
