import { describe, it, expect } from "vitest";
import {
  parseTable, guessMapping, parseIndianDate, planImport, MAX_IMPORT_ROWS,
  type ImportOptions,
} from "@/domain/importer";
import type { Plan } from "@/domain/types";
import { planEndDate } from "@/domain/dates";
import { makeT } from "@/i18n/translate";
import enImporter from "@/i18n/messages/en/importer";
import type { ImportProblem, ImportRowResult, ImportSizeError } from "@/domain/importer";

// The importer returns text keys; check them as the English owner would read them.
const t = makeT("en", { importer: enImporter });
const text = (p: ImportProblem) => t(`importer.problem.${p.code}`, p.vars);
const msgs = (r: ImportRowResult) => r.errors.map(text);
const sizeText = (e: ImportSizeError | null) => (e ? t(`importer.size.${e.code}`, e.vars) : null);

const monthly: Plan = { id: "p-month", name: "Monthly", kind: "time", pricePaise: 100000, durationValue: 1, durationUnit: "month", classCount: null, archivedAt: null };
const pack12: Plan = { id: "p-12", name: "12 classes", kind: "class_pack", pricePaise: 200000, durationValue: 2, durationUnit: "month", classCount: 12, archivedAt: null };

function opts(over: Partial<ImportOptions> = {}): ImportOptions {
  return {
    mapping: ["name", "phone", "plan", "start_date", "end_date", "classes_left"],
    planMap: { Monthly: "p-month", Pack: "p-12" },
    defaultPlanId: null, plans: [monthly, pack12],
    existingPhones: new Set(), today: "2026-12-12", ...over,
  };
}

describe("parseIndianDate", () => {
  it("parses day-first and other formats", () => {
    expect(parseIndianDate("05/01/2027")).toBe("2027-01-05");
    expect(parseIndianDate("5-1-27")).toBe("2027-01-05");
    expect(parseIndianDate("05.01.27")).toBe("2027-01-05");
    expect(parseIndianDate("2027-01-05")).toBe("2027-01-05");
    expect(parseIndianDate("5 Jan 2027")).toBe("2027-01-05");
    expect(parseIndianDate("46392")).toBe("2027-01-05");
  });
  it("rejects impossible or unknown input", () => {
    expect(parseIndianDate("31/02/2027")).toBeNull();
    expect(parseIndianDate("2027-02-30")).toBeNull();
    expect(parseIndianDate("hello")).toBeNull();
    expect(parseIndianDate("")).toBeNull();
    expect(parseIndianDate("100")).toBeNull();
  });
});

describe("parseTable", () => {
  it("handles tab-separated paste", () => {
    const t = parseTable("Name\tPhone\n Priya \t98765 43210\n\n");
    expect(t.headers).toEqual(["Name", "Phone"]);
    expect(t.rows).toEqual([["Priya", "98765 43210"]]);
  });
  it("handles quoted CSV commas", () => {
    const t = parseTable('Name,Phone\n"Sharma, Priya",9876543210');
    expect(t.rows[0][0]).toBe("Sharma, Priya");
  });
});

describe("parseTable row numbers", () => {
  it("reports the spreadsheet row (header = 1) of each data row, counting dropped blank rows", () => {
    const t = parseTable("Name,Phone\nA,1\n\n,\nB,2\n");
    expect(t.rows).toEqual([["A", "1"], ["B", "2"]]);
    expect(t.rowNumbers).toEqual([2, 5]);
  });
});

describe("guessMapping", () => {
  it("maps common headers", () => {
    expect(guessMapping(["Name", "Mobile No", "Expiry"])).toEqual(["name", "phone", "end_date"]);
    expect(guessMapping(["Member", "Package", "Joined", "Sessions Left", "Foo"]))
      .toEqual(["name", "plan", "start_date", "classes_left", "ignore"]);
  });
  it("maps common Hindi and Kannada headers", () => {
    expect(guessMapping(["नाम", "फ़ोन", "प्लान"])).toEqual(["name", "phone", "plan"]);
    expect(guessMapping(["ಹೆಸರು", "ಫೋನ್", "ಪ್ಲಾನ್"])).toEqual(["name", "phone", "plan"]);
  });
});

describe("planImport hardening", () => {
  it("a failed row does not make a later valid row a duplicate", () => {
    const rs = planImport(
      [["", "9876543210", "", "", "", ""], ["B", "98765 43210", "", "", "", ""]],
      opts(),
    );
    expect(rs[0].ok).toBe(false);
    expect(rs[1].ok).toBe(true);
    expect(rs[1].errors).toEqual([]);
  });
  it("still flags the second of two valid rows with the same phone", () => {
    const rs = planImport([["A", "9876543210", "", "", "", ""], ["B", "9876543210", "", "", "", ""]], opts());
    expect(rs[0].ok).toBe(true);
    expect(msgs(rs[1])).toContain("Duplicate phone");
  });
  it("planMap lookups ignore inherited properties", () => {
    const [r] = planImport([["A", "9876543210", "constructor", "", "", ""]], opts());
    expect(r.ok).toBe(false);
    expect(msgs(r)).toContain("Plan not matched: constructor");
    const [r2] = planImport([["A", "9876543210", "__proto__", "", "", ""]], opts());
    expect(msgs(r2)).toContain("Plan not matched: __proto__");
  });
});

describe("planImport", () => {
  it("derives start from end date and plan", () => {
    const [r] = planImport([["Priya", "9876543210", "Monthly", "", "15/01/2027", ""]], opts());
    expect(r.ok).toBe(true);
    expect(r.member).toEqual({ name: "Priya", phoneE164: "+919876543210" });
    expect(r.subscription).toEqual({ planId: "p-month", startDate: "2026-12-16", endDate: "2027-01-15", classesUsed: 0 });
  });
  it("uses planEndDate when only start given", () => {
    const [r] = planImport([["A", "9876543210", "Monthly", "05/01/2027", "", ""]], opts());
    expect(r.subscription?.endDate).toBe("2027-02-04");
  });
  it("flags duplicates vs existing and earlier rows", () => {
    const rs = planImport([["A", "98765 43210", "", "", "", ""]], opts({ existingPhones: new Set(["+919876543210"]) }));
    expect(msgs(rs[0])).toContain("Duplicate phone");
    const rs2 = planImport([["A", "9876543210", "", "", "", ""], ["B", "+91 98765 43210", "", "", "", ""]], opts());
    expect(rs2[0].ok).toBe(true);
    expect(msgs(rs2[1])).toContain("Duplicate phone");
  });
  it("computes classesUsed", () => {
    const [r] = planImport([["A", "9876543210", "Pack", "05/01/2027", "", "3"]], opts());
    expect(r.subscription?.classesUsed).toBe(9);
  });
  it("rejects classes_left of 0, negative, too many", () => {
    for (const [v, msg] of [["0", "Pack already used up"], ["-1", "Classes left"], ["13", "Classes left"]]) {
      const [r] = planImport([["A", "9876543210", "Pack", "05/01/2027", "", v]], opts());
      expect(r.ok).toBe(false);
      expect(msgs(r).join(" ")).toContain(msg);
    }
  });
  it("rejects classes_left on a time plan", () => {
    const [r] = planImport([["A", "9876543210", "Monthly", "05/01/2027", "", "3"]], opts());
    expect(r.ok).toBe(false);
  });
  it("rejects end before start", () => {
    const [r] = planImport([["A", "9876543210", "Monthly", "15/01/2027", "05/01/2027", ""]], opts());
    expect(r.ok).toBe(false);
    expect(msgs(r).join(" ")).toContain("before");
  });
  it("uses both dates as given", () => {
    const [r] = planImport([["A", "9876543210", "Monthly", "05/01/2027", "20/03/2027", ""]], opts());
    expect(r.subscription).toMatchObject({ startDate: "2027-01-05", endDate: "2027-03-20" });
  });
  it("reports missing name, bad phone, bad date", () => {
    expect(planImport([["", "9876543210", "", "", "", ""]], opts())[0].ok).toBe(false);
    expect(msgs(planImport([["A", "12345", "", "", "", ""]], opts())[0])).toContain("Phone number is not a valid Indian mobile");
    expect(msgs(planImport([["A", "9876543210", "Monthly", "31/02/2027", "", ""]], opts())[0])).toContain("Unknown date: 31/02/2027");
  });
  it("member only when no plan and no default", () => {
    const [r] = planImport([["A", "9876543210", "", "", "", ""]], opts());
    expect(r.ok).toBe(true);
    expect(r.subscription).toBeUndefined();
  });
  it("falls back to default plan", () => {
    const [r] = planImport([["A", "9876543210", "", "05/01/2027", "", ""]], opts({ defaultPlanId: "p-month" }));
    expect(r.subscription?.planId).toBe("p-month");
  });
  it("rejects too many rows", () => {
    const rows = Array.from({ length: MAX_IMPORT_ROWS + 1 }, (_, i) => ["A", `98765${String(10000 + i)}`, "", "", "", ""]);
    const rs = planImport(rows, opts());
    expect(rs.every((r) => !r.ok && msgs(r)[0] === "Too many rows (max 1000)")).toBe(true);
  });
});

describe("planImport start-from-end inversion", () => {
  const yearly: Plan = { ...monthly, id: "p-year", name: "Yearly", durationValue: 1, durationUnit: "year" };
  const days60: Plan = { ...monthly, id: "p-60", name: "60 days", durationValue: 60, durationUnit: "day" };
  const o = opts({ plans: [monthly, pack12, yearly, days60], planMap: { Monthly: "p-month", Yearly: "p-year", D60: "p-60" } });
  const cases: [string, string, string, string][] = [
    ["Monthly", "28/02/2027", "2027-02-01", "2027-02-28"],
    ["Monthly", "30/04/2027", "2027-04-01", "2027-04-30"],
    ["Monthly", "31/01/2027", "2027-01-01", "2027-01-31"],
    ["Monthly", "15/01/2027", "2026-12-16", "2027-01-15"],
    ["Yearly", "28/02/2029", "2028-03-01", "2029-02-28"],
    ["D60", "01/03/2027", "2027-01-01", "2027-03-01"],
  ];
  it.each(cases)("%s ending %s", (plan, end, start, endIso) => {
    const [r] = planImport([["A", "9876543210", plan, "", end, ""]], o);
    expect(r.subscription?.startDate).toBe(start);
    expect(r.subscription?.endDate).toBe(endIso);
    const p = o.plans.find((x) => x.id === o.planMap[plan])!;
    expect(planEndDate(start, p.durationValue, p.durationUnit)).toBe(endIso);
  });
  it("keeps an unreachable end as imported", () => {
    const [r] = planImport([["A", "9876543210", "Monthly", "", "30/03/2027", ""]], o);
    expect(r.ok).toBe(true);
    expect(r.subscription?.endDate).toBe("2027-03-30");
  });
});

import { importSizeError, projectToMapped, planImport as plan2 } from "@/domain/importer";
describe("projectToMapped / importSizeError", () => {
  const rows = [["Asha", "x".repeat(2000), "98765 00001", "junk"], ["Bala", "y", "98765 00002", "junk"]];
  const mapping = ["name", "ignore", "phone", "ignore"] as const;
  it("drops ignored columns and re-indexes the mapping", () => {
    const p = projectToMapped(rows, [...mapping]);
    expect(p.mapping).toEqual(["name", "phone"]);
    expect(p.rows).toEqual([["Asha", "98765 00001"], ["Bala", "98765 00002"]]);
  });
  it("gives the same import result as the full table", () => {
    const o = { plans: [], planMap: {}, defaultPlanId: null, existingPhones: new Set<string>(), today: "2026-12-12" };
    const full = plan2(rows, { ...o, mapping: [...mapping] });
    const p = projectToMapped(rows, [...mapping]);
    expect(plan2(p.rows, { ...o, mapping: p.mapping })).toEqual(full);
  });
  it("a huge ignored cell no longer trips the size check", () => {
    const p = projectToMapped(rows, [...mapping]);
    expect(sizeText(importSizeError(p.rows, p.mapping))).toBeNull();
  });
  it("explains too many rows, long cells and wide tables in plain English", () => {
    expect(sizeText(importSizeError(Array.from({ length: MAX_IMPORT_ROWS + 1 }, () => ["a"]), ["name"]))).toMatch(/at most 1000/);
    expect(sizeText(importSizeError([["ok"], ["z".repeat(501)]], ["name"]))).toMatch(/Row 2 has a very long entry/);
    expect(sizeText(importSizeError([["a"]], Array.from({ length: 51 }, () => "name" as const)))).toMatch(/Too many columns/);
  });
});
