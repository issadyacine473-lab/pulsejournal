import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { assetLogo } from "./assetLogo";

describe("assetLogo", () => {
  it.each([
    ["NVDA", "nvidia"],
    [" aapl ", "apple"],
    ["NASDAQ:MSFT", "microsoft"],
    ["AAPL.US", "apple"],
    ["BTCUSDT", "bitcoin"],
    ["BINANCE:ETHUSDT", "ethereum"],
    ["BTC/USD", "bitcoin"],
    ["SOL-PERP", "solana"],
    ["BTC", "bitcoin"],
    ["USDT", "tether"],
  ])("%s → %s", (symbol, logo) => expect(assetLogo(symbol)).toBe(logo));

  it.each(["EURUSD", "GBPJPY", "ES", "CONSTRUCTOR", "constructor", "", "AAPLX", "USD"])(
    "no logo for %s",
    (symbol) => expect(assetLogo(symbol)).toBeNull(),
  );

  it("only points to logos present in the sprite", () => {
    const sprite = readFileSync("src/assets/logos.svg", "utf8");
    const source = readFileSync("src/lib/assetLogo.ts", "utf8");
    const ids = [...source.matchAll(/^ {2}\w+: "(\w+)",$/gm)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThan(50);
    for (const id of ids) expect(sprite).toContain(`id="${id}"`);
  });
});
