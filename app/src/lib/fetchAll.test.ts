import { describe, expect, it } from "vitest";
import { fetchAllRows } from "./fetchAll";

const table = Array.from({ length: 2500 }, (_, i) => ({ id: String(i) }));

describe("fetchAllRows", () => {
  it.each([1000, 400])("loads everything with a server cap of %i", async (cap) => {
    const res = await fetchAllRows(async (from, to) => ({
      data: table.slice(from, Math.min(to + 1, from + cap)),
      error: null,
      count: table.length,
    }));
    expect(res.data).toEqual(table);
  });

  it("works without a count and on an empty table", async () => {
    const load = (rows: { id: string }[]) =>
      fetchAllRows(async (from, to) => ({ data: rows.slice(from, to + 1), error: null }));
    expect((await load(table)).data).toHaveLength(2500);
    expect((await load([])).data).toEqual([]);
  });

  it("returns the error rather than a partial result", async () => {
    const res = await fetchAllRows(async (from) =>
      from === 0
        ? { data: table.slice(0, 1000), error: null, count: 2500 }
        : { data: null, error: { message: "boom" } },
    );
    expect(res).toEqual({ data: [], error: { message: "boom" } });
  });
});
