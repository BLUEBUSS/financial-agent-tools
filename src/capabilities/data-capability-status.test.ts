import { describe, expect, it } from "vitest";
import { buildDataCapabilitySnapshot } from "./data-capability-status.js";

describe("data capability status", () => {
  it("derives activation from the actual registry and reports config names without values", () => {
    const snapshot = buildDataCapabilitySnapshot({
      registeredTools: new Set(["us_equity_market_data", "kline_analysis"]),
      configured: {
        EODHD_API_TOKEN: true,
        EODHD_API_KEY: false,
        ALPHA_VANTAGE_API_KEY: false,
        X_API_BEARER_TOKEN: true,
      },
      xProvider: "x-api",
    });

    expect(snapshot).toMatchObject({
      schemaVersion: "fin-core.data-capabilities.v1",
      contracts: {
        quality: "fin-core.data-quality.v1",
        marketSeries: "fin-core.market-series.v1",
      },
    });
    expect(
      snapshot.capabilities.find((item) => item.tool === "us_equity_market_data"),
    ).toMatchObject({ registered: true, state: "configured_unverified" });
    expect(snapshot.capabilities.find((item) => item.tool === "market_pulse")).toMatchObject({
      registered: false,
    });
    expect(snapshot.capabilities.find((item) => item.tool === "kline_analysis")).toMatchObject({
      registered: true,
      state: "configured_unverified",
    });
    expect(JSON.stringify(snapshot)).not.toContain("secret");
    expect(JSON.stringify(snapshot)).not.toContain("FINCLAW");
    expect(JSON.stringify(snapshot)).not.toContain("xMarketIntelligence");
    expect(
      snapshot.capabilities.flatMap((item) => item.routes).flatMap((route) => route.configNames),
    ).toContain("EODHD_API_TOKEN");
  });

  it("keeps fixture and public routes honest when optional credentials are absent", () => {
    const snapshot = buildDataCapabilitySnapshot({
      registeredTools: new Set(["crypto_market_data", "market_pulse", "kline_analysis"]),
      configured: {},
      xProvider: "fixture",
    });

    expect(snapshot.capabilities.find((item) => item.tool === "crypto_market_data")).toMatchObject({
      state: "available_without_config",
    });
    expect(snapshot.capabilities.find((item) => item.tool === "market_pulse")).toMatchObject({
      state: "fixture_only",
    });
    expect(snapshot.capabilities.find((item) => item.tool === "kline_analysis")).toMatchObject({
      state: "fixture_only",
    });
  });
});
