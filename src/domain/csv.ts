/** One CSV cell: formula-injection guarded, then quoted when needed. */
export function csvCell(value: string | number | null | undefined): string {
  let s = value === null || value === undefined ? "" : String(value);
  // Spreadsheets run cells starting with = @ (and tab/CR) as formulas; + and - are fine only for phone/number-like text.
  if (/^[=@\t\r]/.test(s) || (/^[+-]/.test(s) && !/^[+-][0-9 -]+$/.test(s))) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(header: string[], rows: (string | number | null | undefined)[][]): string {
  return [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
