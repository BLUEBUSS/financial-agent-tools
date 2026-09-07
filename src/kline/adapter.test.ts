import { describe, expect, it } from "vitest";
import { normalizeMarketRecords } from "./adapter.js";

describe("market record adapter", () => {
  it("normalizes cash-equity and perpetual payloads while preserving identity", () => {
    const records = normalizeMarketRecords(
      [
        { trade_date: "2026-01-02", open: "10", high: "12", low: "9", close: "11", vol: "100" },
        { timestamp: 1768003200000, o: 11, h: 13, l: 10, c: 12, v: 200 },
      ],
      {
        symbol: "NVDA",
        displayName: "NVIDIA",
        market: "US",
        venue: "NASDAQ",
        assetType: "cash_equity",
        currency: "USD",
      },
      { provider: "unit-fixture", source: "synthetic market records" },
    );

    expect(records).toMatchObject({
      schemaVersion: "fin-core.market-series.v1",
      timeframe: "1d",
      quality: {
        schemaVersion: "fin-core.data-quality.v1",
        grade: "good",
        recordCount: 2,
      },
    });
    expect(records.candles).toHaveLength(2);
    expect(records.candles[0]).toMatchObject({
      open: 10,
      high: 12,
      low: 9,
      close: 11,
      volume: 100,
    });
    expect(records.candles[1]?.timestamp).toBe("2026-01-10");
    expect(records.instrument.assetType).toBe("cash_equity");
    expect(records.provenance.mode).toBe("live");
    expect(records.provenance.schemaVersion).toBe("fin-core.provenance.v1");
    expect(records.provenance.coverage).toBe("2026-01-02 to 2026-01-10");
    expect(records.sources).toEqual([
      expect.objectContaining({
        provider: "unit-fixture",
        source: "synthetic market records",
      }),
    ]);
  });

  it("marks the normalized series partial when malformed candles are discarded", () => {
    const records = normalizeMarketRecords(
      [
        { date: "2026-01-02", open: 10, high: 12, low: 9, close: 11, volume: 100 },
        { date: "2026-01-03", open: 11, high: 10, low: 9, close: 12, volume: 100 },
        { date: "not-a-date", open: 11, high: 13, low: 10, close: 12, volume: 100 },
      ],
      {
        symbol: "BABA",
        displayName: "Alibaba",
        market: "US",
        venue: "US_EQUITY",
        assetType: "cash_equity",
        currency: "USD",
      },
      { provider: "eodhd", source: "EOD Historical Data", requested: "2026-01-01 to 2026-01-31" },
    );

    expect(records.coverage.status).toBe("partial");
    expect(records.quality).toMatchObject({ grade: "degraded", score: 75, recordCount: 1 });
    expect(records.issues).toEqual([
      expect.objectContaining({ code: "INVALID_CANDLE", droppedRecordCount: 2 }),
    ]);
  });

  it("drops malformed OHLCV, replaces duplicate dates, and makes degradation explicit", () => {
    const result = normalizeMarketRecords(
      [
        {
          date: "2026-08-18",
          open: 100,
          high: 103,
          low: 99,
          close: 102,
          volume: 1_000,
          provider: "eodhd",
          source: "EOD Historical Data",
        },
        {
          date: "2026-08-18",
          open: 101,
          high: 104,
          low: 100,
          close: 103,
          volume: 1_100,
          provider: "eodhd",
          source: "EOD Historical Data",
        },
        {
          date: "2026-02-30",
          open: 100,
          high: 103,
          low: 99,
          close: 102,
          volume: 1_000,
        },
        { date: "2026-08-19", open: 100, high: 99, low: 98, close: 101, volume: 1_000 },
        { date: "2026-08-20", open: 100, high: 102, low: 99, close: 101 },
      ],
      {
        symbol: "BABA",
        displayName: "Alibaba Group",
        market: "US",
        venue: "NYSE",
        assetType: "cash_equity",
        currency: "USD",
      },
      {
        provider: "eodhd",
        source: "EOD Historical Data",
        requested: "2026-05-21 to 2026-08-21",
      },
    );

    expect(result.candles).toEqual([
      {
        timestamp: "2026-08-18",
        open: 101,
        high: 104,
        low: 100,
        close: 103,
        volume: 1_100,
      },
    ]);
    expect(result.coverage.status).toBe("partial");
    expect(result.quality).toMatchObject({
      status: "partial",
      grade: "degraded",
      recordCount: 1,
      attributedRecordCount: 1,
    });
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: "INVALID_CANDLE", droppedRecordCount: 3 }),
        expect.objectContaining({ code: "DUPLICATE_CANDLE", droppedRecordCount: 1 }),
      ]),
    );
  });
});
