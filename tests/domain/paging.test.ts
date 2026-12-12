import { describe, it, expect } from "vitest";
import { fetchAllPages } from "../../src/lib/paging";

describe("fetchAllPages", () => {
  it("combines pages until a short page", async () => {
    const sizes = [1000, 1000, 3];
    const ranges: Array<[number, number]> = [];
    let call = 0;
    const rows = await fetchAllPages<number>(async (from, to) => {
      ranges.push([from, to]);
      return { data: Array.from({ length: sizes[call++] }, (_, i) => from + i), error: null };
    });
    expect(rows).toHaveLength(2003);
    expect(ranges).toEqual([[0, 999], [1000, 1999], [2000, 2999]]);
  });

  it("throws on error", async () => {
    await expect(fetchAllPages(async () => ({ data: null, error: new Error("x") }))).rejects.toThrow();
  });
});
