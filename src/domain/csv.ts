/** One CSV cell: formula-injection guarded, then quoted when needed. */
export function csvCell(value: string | number | null | undefined): string {
  let s = value === null || value === undefined ? "" : String(value);
  // Spreadsheets run cells starting with = @ (and tab/CR) as formulas; + and - are fine only for phone/number-like text.
  if (/^[=@\t\r]/.test(s) || (/^[+-]/.test(s) && !/^[+-][0-9 -]+$/.test(s))) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

type Cell = string | number | null | undefined;

/** Starts with a UTF-8 byte-order mark so Excel reads names in Indian scripts correctly. */
export function toCsv(header: string[], rows: Cell[][]): string {
  return "\uFEFF" + [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

/** 150050 -> "1500.50"; whole rupees keep two decimals so a column reads the same all the way down. */
export function paiseToRupees(paise: number): string {
  return (paise / 100).toFixed(2);
}

/** Header and rows for export: every `*_paise` column is followed by a `*_rupees` column (paise is kept). */
export function withRupeeColumns(cols: readonly string[], rows: Record<string, Cell>[]): { header: string[]; rows: Cell[][] } {
  const header: string[] = [];
  for (const c of cols) {
    header.push(c);
    if (c.endsWith("_paise")) header.push(c.replace(/_paise$/, "_rupees"));
  }
  return {
    header,
    rows: rows.map((r) =>
      cols.flatMap((c): Cell[] => {
        const v = r[c];
        if (!c.endsWith("_paise")) return [v];
        return [v, typeof v === "number" ? paiseToRupees(v) : ""];
      }),
    ),
  };
}
