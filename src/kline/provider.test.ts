import { describe, expect, it, vi } from "vitest";
import type { TradfiPerpetualProvider } from "../tools/tradfi-perpetual/provider.js";
import type { UsEquityMarketProvider } from "../tools/us-data/provider.js";
import {
  createBinanceTradfiKlineMarketDataProvider,
  createUsEquityKlineMarketDataProvider,
} from "./provider.js";

describe("US equity K-line market provider", () => {
  it("keeps the latest open Binance BABA bar and marks the analysis provisional", async () => {
    const start = Date.parse("2026-05-21T00:00:00.000Z");
    const records = Array.from({ length: 93 }, (_, index) => {
      const openTime = start + index * 86_400_000;
      const open = 120 + index * 0.1;
      return {
        dataType: "trade_ohlcv" as const,
        instrumentClass: "equity_linked_perpetual" as const,
        venue: "binance" as const,
        venueSymbol: "BABAUSDT",
        underlyingSymbol: "BABA",
        underlyingMarket: "US_EQUITY" as const,
        underlyingType: "EQUITY" as const,
        underlyingSubTypes: ["TradFi"],
        quoteAsset: "USDT",
        settlementAsset: "USDT",
        contractType: "TRADIFI_PERPETUAL" as const,
        tradingStatus: "TRADING",
        onboardDate: "2026-04-20T13:50:00.000Z",
        isCashEquity: false as const,
        provider: "binance",
        sourceEndpoint: "GET /fapi/v1/klines",
        timestamp: new Date(openTime).toISOString(),
        openTime: new Date(openTime).toISOString(),
        closeTime: new Date(openTime + 86_400_000 - 1).toISOString(),
        isClosed: index < 92,
        interval: "1d",
        priceSeries: "trade",
        open,
        high: open + 2,
        low: open - 1,
        close: open + 1,
        volume: 1_000 + index,
      };
    });
    const getData: TradfiPerpetualProvider["getData"] = vi.fn(async () => ({
      status: "complete" as const,
      sections: [
        {
          dataType: "trade_ohlcv" as const,
          status: "complete" as const,
          records,
          coverage: {
            requestedStartTime: "2026-05-21T00:00:00.000Z",
            requestedEndTime: "2026-08-21T12:00:00.000Z",
            availableStartTime: "2026-05-21T00:00:00.000Z",
            availableEndTime: "2026-08-21T23:59:59.999Z",
            isComplete: true,
          },
        },
      ],
    }));
    const upstream: TradfiPerpetualProvider = { id: "binance", getData };
    const provider = createBinanceTradfiKlineMarketDataProvider(
      upstream,
      () => new Date("2026-08-21T12:00:00.000Z"),
    );

    const result = await provider.getMarketSeries({
      symbol: "BABA",
      market: "US",
      timeframe: "1d",
      lookback: "3m",
    });

    expect(getData).toHaveBeenCalledWith(
      expect.objectContaining({
        userQuery: expect.stringContaining("Binance"),
        action: "ohlcv",
        symbol: "BABA",
        priceSeries: "trade",
        interval: "1d",
        startTime: "2026-05-21T00:00:00.000Z",
        endTime: "2026-08-21T12:00:00.000Z",
        dataTypes: ["trade_ohlcv"],
      }),
    );
    expect(result).toMatchObject({
      instrument: {
        symbol: "BABAUSDT",
        market: "BINANCE_TRADFI",
        venue: "Binance USDⓈ-M",
        assetType: "perpetual",
        currency: "USDT",
      },
      provenance: {
        mode: "live",
        source: "Binance USDⓈ-M equity-linked perpetual",
      },
      coverage: { status: "partial", end: "2026-08-21" },
      quality: { status: "partial", grade: "degraded", recordCount: 93 },
      sources: [
        {
          provider: "binance",
          source: "Binance USDⓈ-M equity-linked perpetual",
          url: "https://developers.binance.com/docs/derivatives/usds-margined-futures/market-data/rest-api/Kline-Candlestick-Data",
        },
      ],
    });
    expect(result.candles).toHaveLength(93);
    expect(result.candles.at(-1)).toMatchObject({
      timestamp: "2026-08-21",
      close: 130.2,
      status: "open",
    });
    expect(result.issues).toContainEqual(
      expect.objectContaining({
        code: "DERIVATIVE_PROXY",
        message: expect.stringContaining("not cash-equity"),
      }),
    );
    expect(result.issues).toContainEqual(
      expect.objectContaining({
        code: "OPEN_CANDLE",
        message: expect.stringContaining("provisional"),
      }),
    );
  });

  it("routes BABA 3m daily through the existing US provider and preserves quality metadata", async () => {
    const getEquityMarketData = vi.fn(async () => ({
      status: "partial" as const,
      issues: [{ code: "PROVIDER_FALLBACK" as const, message: "fallback used" }],
      sections: [
        {
          dataType: "ohlcv" as const,
          status: "partial" as const,
          issues: [{ code: "PARTIAL_DATA" as const, message: "one malformed bar" }],
          records: [
            {
              dataType: "ohlcv" as const,
              symbol: "BABA",
              date: "2026-08-20",
              open: 120,
              high: 124,
              low: 119,
              close: 123,
              volume: 10_000,
              frequency: "daily" as const,
              currency: "USD" as const,
              provider: "alpha_vantage",
              source: "Alpha Vantage",
            },
          ],
        },
      ],
    }));
    const upstream: UsEquityMarketProvider = { id: "us-data-router", getEquityMarketData };
    const provider = createUsEquityKlineMarketDataProvider(
      upstream,
      () => new Date("2026-08-21T00:00:00.000Z"),
    );

    const result = await provider.getMarketSeries({
      symbol: "BABA",
      market: "US",
      timeframe: "1d",
      lookback: "3m",
    });

    expect(getEquityMarketData).toHaveBeenCalledWith({
      symbol: "BABA",
      provider: "auto",
      frequency: "daily",
      adjustment: "adjusted",
      startDate: "2026-05-21",
      endDate: "2026-08-21",
      limit: 100,
    });
    expect(result).toMatchObject({
      schemaVersion: "fin-core.market-series.v1",
      timeframe: "1d",
      provenance: {
        schemaVersion: "fin-core.provenance.v1",
        mode: "live",
        source: "Alpha Vantage",
      },
      coverage: {
        requested: "2026-05-21 to 2026-08-21",
        status: "partial",
      },
      quality: {
        status: "partial",
        grade: "degraded",
        fallbackUsed: true,
        attributedRecordCount: 1,
      },
      sources: [{ provider: "alpha_vantage", source: "Alpha Vantage" }],
    });
    expect(result.issues).toEqual(
      expect.arrayContaining([
        { code: "PROVIDER_FALLBACK", message: "fallback used" },
        { code: "PARTIAL_DATA", message: "one malformed bar" },
        expect.objectContaining({ code: "INSUFFICIENT_COVERAGE" }),
      ]),
    );
  });

  it("rejects unsupported routes without expanding providers", async () => {
    const upstream: UsEquityMarketProvider = {
      id: "us-data-router",
      getEquityMarketData: vi.fn(),
    };
    const provider = createUsEquityKlineMarketDataProvider(upstream);

    await expect(
      provider.getMarketSeries({
        symbol: "BABA",
        market: "HK",
        timeframe: "1d",
        lookback: "3m",
      }),
    ).rejects.toThrow("Unsupported K-line route");
    expect(upstream.getEquityMarketData).not.toHaveBeenCalled();
  });

  it("does not label a sparse three-month response as complete coverage", async () => {
    const upstream: UsEquityMarketProvider = {
      id: "us-data-router",
      async getEquityMarketData() {
        return {
          status: "complete",
          sections: [
            {
              dataType: "ohlcv",
              status: "complete",
              records: [
                {
                  dataType: "ohlcv",
                  symbol: "BABA",
                  date: "2026-08-20",
                  open: 120,
                  high: 124,
                  low: 119,
                  close: 123,
                  volume: 10_000,
                  frequency: "daily",
                  currency: "USD",
                  provider: "eodhd",
                  source: "EOD Historical Data",
                },
              ],
            },
          ],
        };
      },
    };
    const provider = createUsEquityKlineMarketDataProvider(
      upstream,
      () => new Date("2026-08-21T00:00:00.000Z"),
    );

    const result = await provider.getMarketSeries({
      symbol: "BABA",
      market: "US",
      timeframe: "1d",
      lookback: "3m",
    });

    expect(result.coverage.status).toBe("partial");
    expect(result.quality).toMatchObject({ status: "partial", grade: "degraded" });
    expect(result.issues).toContainEqual(
      expect.objectContaining({ code: "INSUFFICIENT_COVERAGE" }),
    );
  });
});
