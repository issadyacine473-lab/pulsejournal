import { describe, expect, it } from "vitest";
import {
  detectDateOrder,
  detectDecimalSeparator,
  excludeExisting,
  feesAreNegative,
  parseDateIso,
  parseNumber,
} from "./csvImport";

describe("parseNumber", () => {
  it.each([
    ["1,234.50", 1234.5],
    ["1.234,50", 1234.5],
    ["1,234,567", 1234567],
    ["1.234.567", 1234567],
    ["(50.00)", -50],
    ["($1,250.75)", -1250.75],
    ["-$12.50", -12.5],
    ["$-12.50", -12.5],
    ["−50", -50],
    ["50-", -50],
    ["-12,5", -12.5],
    ["0,123", 0.123],
    ["1 234,56 €", 1234.56],
    ["1'234.50 CHF", 1234.5],
    ["USD 100", 100],
    ["100 USDT", 100],
    ["1e-5", 0.00001],
    ["0", 0],
  ])("reads %s", (raw, expected) => expect(parseNumber(raw)).toBe(expected));

  it("uses the file convention for ambiguous values", () => {
    expect(parseNumber("1,234", ".")).toBe(1234);
    expect(parseNumber("1,234", ",")).toBe(1.234);
    expect(parseNumber("1.234", ".")).toBe(1.234);
    expect(parseNumber("1.234", ",")).toBe(1234);
  });

  it.each(["", null, "abc", "n/a", "-", "12abc34"])("rejects %s", (raw) =>
    expect(parseNumber(raw)).toBeNull(),
  );
});

describe("format detection", () => {
  it("finds the decimal separator from the other rows", () => {
    expect(detectDecimalSeparator(["1,234", "12.50"])).toEqual({ value: ".", ambiguous: false });
    expect(detectDecimalSeparator(["1,234", "12,50"])).toEqual({ value: ",", ambiguous: false });
    expect(detectDecimalSeparator(["1,234", "50"])).toEqual({ value: ".", ambiguous: true });
    expect(detectDecimalSeparator(["50", "60"])).toEqual({ value: ".", ambiguous: false });
  });

  it("finds the date order from the other rows", () => {
    expect(detectDateOrder(["03/04/2026", "12/24/2026"])).toEqual({ value: "mdy", ambiguous: false });
    expect(detectDateOrder(["03/04/2026", "24/12/2026"])).toEqual({ value: "dmy", ambiguous: false });
    expect(detectDateOrder(["03/04/2026"])).toEqual({ value: "dmy", ambiguous: true });
    expect(detectDateOrder(["2026-04-03"])).toEqual({ value: "dmy", ambiguous: false });
  });
});

describe("parseDateIso", () => {
  it("applies the chosen order", () => {
    expect(parseDateIso("03/04/2026", "dmy")).toBe("2026-04-03T12:00:00.000Z");
    expect(parseDateIso("03/04/2026", "mdy")).toBe("2026-03-04T12:00:00.000Z");
    expect(parseDateIso("03.04.26 09:30", "dmy")).toBe("2026-04-03T09:30:00.000Z");
  });
  it("reads AM/PM", () => {
    expect(parseDateIso("12/24/2026 3:45 PM", "mdy")).toBe("2026-12-24T15:45:00.000Z");
    expect(parseDateIso("12/24/2026, 12:05:00 AM", "mdy")).toBe("2026-12-24T00:05:00.000Z");
  });
  it("skips impossible dates instead of swapping them", () => {
    expect(parseDateIso("12/24/2026", "dmy")).toBeNull();
    expect(parseDateIso("31/02/2026", "dmy")).toBeNull();
  });
});

describe("excludeExisting", () => {
  const trade = { symbol: "EURUSD", side: "long", closed_at: "2026-04-03T12:00:00.000Z", pnl: 50, fees: 1 };
  const stored = { ...trade, symbol: "eurusd", closed_at: "2026-04-03T12:00:00+00:00" };

  it("skips a re-imported file, including identical rows", () => {
    expect(excludeExisting([trade, trade], [])).toHaveLength(2);
    expect(excludeExisting([trade, trade], [stored, stored])).toHaveLength(0);
    expect(excludeExisting([trade, trade], [stored])).toHaveLength(1);
  });
  it("keeps trades that differ", () => {
    expect(excludeExisting([{ ...trade, pnl: 51 }], [stored])).toHaveLength(1);
  });
});

describe("feesAreNegative", () => {
  it("detects brokers that export costs as negative amounts", () => {
    expect(feesAreNegative([-7, -3.5, 0, null])).toBe(true);
    expect(feesAreNegative([-7, -3.5, 1.2])).toBe(true);
  });
  it("keeps positive costs as they are", () => {
    expect(feesAreNegative([7, 3.5, -1])).toBe(false);
    expect(feesAreNegative([0, null])).toBe(false);
  });
});
