import { describe, expect, it } from "vitest";
import { isBlankRow, toImportInput, type QuickRow } from "@/domain/quickAdd";
import { planImport } from "@/domain/importer";
import { planEndDate } from "@/domain/dates";
import type { Plan } from "@/domain/types";

const monthly: Plan = { id: "p-month", name: "Monthly", kind: "time", pricePaise: 150000, durationValue: 1, durationUnit: "month", classCount: null, archivedAt: null };
const pack: Plan = { id: "p-pack", name: "10-class pack", kind: "class_pack", pricePaise: 200000, durationValue: 2, durationUnit: "month", classCount: 10, archivedAt: null };

const row = (over: Partial<QuickRow> = {}): QuickRow => ({ name: "Asha Rao", phone: "9876543210", planId: "p-month", lastPaid: "2026-12-01", ...over });

function preview(rows: QuickRow[], existingPhones: string[] = []) {
  const input = toImportInput(rows);
  return planImport(input.rows, {
    mapping: input.mapping, planMap: input.planMap, defaultPlanId: input.defaultPlanId,
    plans: [monthly, pack], existingPhones: new Set(existingPhones), today: "2026-12-19",
  });
}

describe("quick add", () => {
  it("treats a row with no name and no phone as blank", () => {
    expect(isBlankRow(row({ name: " ", phone: "" }))).toBe(true);
    expect(isBlankRow(row({ name: "", phone: "98" }))).toBe(false);
  });

  it("drops blank rows and maps each row to name, phone, plan, last paid", () => {
    const input = toImportInput([row(), row({ name: "", phone: "" })]);
    expect(input.rows).toEqual([["Asha Rao", "9876543210", "p-month", "2026-12-01"]]);
    expect(input.mapping).toEqual(["name", "phone", "plan", "start_date"]);
    expect(input.planMap).toEqual({ "p-month": "p-month" });
    expect(input.defaultPlanId).toBeNull();
  });

  it("ends the plan one plan-length after the last payment", () => {
    const [r] = preview([row()]);
    expect(r.ok).toBe(true);
    expect(r.subscription).toEqual({ planId: "p-month", startDate: "2026-12-01", endDate: planEndDate("2026-12-01", 1, "month"), classesUsed: 0 });
  });

  it("starts a class pack with no classes used", () => {
    const [r] = preview([row({ planId: "p-pack" })]);
    expect(r.subscription?.classesUsed).toBe(0);
  });

  it("flags a phone typed twice, and keeps the first row", () => {
    const [a, b] = preview([row(), row({ name: "Asha Two", phone: "+91 98765 43210" })]);
    expect(a.ok).toBe(true);
    expect(b.errors.map((e) => e.code)).toContain("duplicatePhone");
  });

  it("flags a phone already on file", () => {
    const [r] = preview([row()], ["+919876543210"]);
    expect(r.errors.map((e) => e.code)).toContain("duplicatePhone");
  });

  it("flags a bad phone", () => {
    const [r] = preview([row({ phone: "12345" })]);
    expect(r.errors.map((e) => e.code)).toContain("badPhone");
  });
});
