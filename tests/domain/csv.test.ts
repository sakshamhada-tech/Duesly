import { describe, it, expect } from "vitest";
import { csvCell, paiseToRupees, toCsv, withRupeeColumns } from "@/domain/csv";

describe("csvCell", () => {
  it("leaves plain text alone and empties null", () => {
    expect(csvCell("Priya Sharma")).toBe("Priya Sharma");
    expect(csvCell(null)).toBe("");
    expect(csvCell(1500)).toBe("1500");
  });
  it("quotes cells with commas, quotes and newlines", () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell("one\ntwo")).toBe('"one\ntwo"');
  });
  it("guards against spreadsheet formulas", () => {
    expect(csvCell("=SUM(A1)")).toBe("'=SUM(A1)");
    expect(csvCell("@cmd")).toBe("'@cmd");
    expect(csvCell("+cmd|' /C calc'!A0")).toBe("'+cmd|' /C calc'!A0");
    expect(csvCell("-2+3")).toBe("'-2+3");
    expect(csvCell("\tcmd")).toBe("'\tcmd");
  });
  it("keeps phone-like and numeric values starting with + or -", () => {
    expect(csvCell("+919876543210")).toBe("+919876543210");
    expect(csvCell("+91 98765-43210")).toBe("+91 98765-43210");
    expect(csvCell("-500")).toBe("-500");
  });
  it("guards then quotes when both apply", () => {
    expect(csvCell('=HYPERLINK("x","y")')).toBe('"\'=HYPERLINK(""x"",""y"")"');
  });
});

describe("toCsv", () => {
  it("writes a header and rows with CRLF line ends", () => {
    expect(toCsv(["name", "note"], [["A", null], ["B", "x,y"]])).toBe('\uFEFFname,note\r\nA,\r\nB,"x,y"\r\n');
  });
  it("writes just the header for no rows", () => {
    expect(toCsv(["name"], [])).toBe("\uFEFFname\r\n");
  });
});

describe("export helpers", () => {
  it("starts with a UTF-8 BOM", () => expect(toCsv(["a"], []).charCodeAt(0)).toBe(0xfeff));
  it("formats paise as rupees", () => {
    expect(paiseToRupees(150000)).toBe("1500.00");
    expect(paiseToRupees(150050)).toBe("1500.50");
    expect(paiseToRupees(5)).toBe("0.05");
  });
  it("adds a rupees column after each paise column and keeps paise", () => {
    const { header, rows } = withRupeeColumns(["id", "amount_paise", "note"], [
      { id: "a", amount_paise: 150050, note: "x" },
      { id: "b", amount_paise: null, note: null },
    ]);
    expect(header).toEqual(["id", "amount_paise", "amount_rupees", "note"]);
    expect(rows).toEqual([["a", 150050, "1500.50", "x"], ["b", null, "", null]]);
  });
});
