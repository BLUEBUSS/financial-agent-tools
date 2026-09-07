import { describe, expect, it } from "vitest";
import { buildDemoKlineSpec } from "./fixture.js";

describe("K-line domain contract", () => {
  it("returns deterministic, identity-aware demo candles", () => {
    const first = buildDemoKlineSpec();
    const second = buildDemoKlineSpec();

    expect(first).toEqual(second);
    expect(first.schemaVersion).toBe("kline.v1");
    expect(first.instrument).toMatchObject({
      symbol: "BABA",
      market: "US",
      venue: "NYSE",
      assetType: "cash_equity",
    });
    expect(first.candles.length).toBeGreaterThanOrEqual(60);
    expect(new Set(first.candles.map((candle) => candle.timestamp)).size).toBe(
      first.candles.length,
    );
    expect(first.candles.every((candle) => candle.high >= candle.open)).toBe(true);
    expect(first.candles.every((candle) => candle.high >= candle.close)).toBe(true);
    expect(first.candles.every((candle) => candle.low <= candle.open)).toBe(true);
    expect(first.candles.every((candle) => candle.low <= candle.close)).toBe(true);
  });
});
