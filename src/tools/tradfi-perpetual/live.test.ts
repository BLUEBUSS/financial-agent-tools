import { expect, it } from "vitest";
import {
  createDefaultTradfiPerpetualProvider,
  enrichTradfiPerpetualResultWithAnalytics,
  formatTechnicalAnalysisResult,
  normalizeTradfiPerpetualInput,
} from "./index.js";

const liveIt = process.env.TRADFI_PERPETUAL_LIVE === "1" ? it : it.skip;

liveIt(
  "reads Binance TradFi instruments and the SK Hynix technical bundle",
  async () => {
    const provider = createDefaultTradfiPerpetualProvider();
    const instruments = await provider.getData(
      normalizeTradfiPerpetualInput({
        user_query: "币安现在有哪些股票永续合约",
        action: "instruments",
      }),
    );
    const instrumentRecords = instruments.sections.flatMap((section) => section.records);
    const selectedInstruments = instrumentRecords.filter((record) =>
      ["SKHYNIX", "NVDA", "AAPL", "MU"].includes(String(record.underlyingSymbol)),
    );

    expect(instrumentRecords.length).toBeGreaterThan(0);
    expect(selectedInstruments.some((record) => record.underlyingSymbol === "SKHYNIX")).toBe(true);

    const technicalQuery = normalizeTradfiPerpetualInput({
      user_query: "帮我看看 bn 上的 SK 海力士近3个月永续合约数据并作技术面分析",
      action: "technical_analysis_input",
      symbol: "SK 海力士",
      interval: "1d",
      start_time: "2026-04-14T00:00:00+08:00",
      end_time: "2026-07-14T12:00:00+08:00",
      limit: 500,
    });
    const technical = enrichTradfiPerpetualResultWithAnalytics(
      technicalQuery,
      await provider.getData(technicalQuery),
    );
    const sectionSummary = technical.sections.map((section) => ({
      dataType: section.dataType,
      status: section.status,
      count: section.records.length,
      coverage: section.coverage,
      issues: section.issues,
    }));
    const inlineSummary = formatTechnicalAnalysisResult(technical);

    expect(technical.sections.map((section) => section.dataType)).toEqual([
      "snapshot",
      "trade_ohlcv",
      "technical_indicators",
    ]);
    expect(
      technical.sections
        .filter((section) => section.dataType.endsWith("ohlcv"))
        .every((section) => section.records.length > 0),
    ).toBe(true);
    const indicatorRecord = technical.sections.find(
      (section) => section.dataType === "technical_indicators",
    )?.records[0];
    expect(indicatorRecord?.usesClosedBarsOnly).toBe(true);
    expect(indicatorRecord?.calculatedIndicators).toContain("macdHistogram");
    expect(indicatorRecord?.calculatedIndicators).toContain("rsi14");
    expect(inlineSummary.length).toBeLessThan(2_000);
    expect(inlineSummary).toContain("Do not fetch raw bars or use exec/Python");

    console.info(
      JSON.stringify(
        {
          provider: provider.id,
          instrumentStatus: instruments.status,
          instrumentCount: instrumentRecords.length,
          selectedInstruments: selectedInstruments.map((record) => ({
            venueSymbol: record.venueSymbol,
            underlyingSymbol: record.underlyingSymbol,
            underlyingMarket: record.underlyingMarket,
            onboardDate: record.onboardDate,
            status: record.tradingStatus,
          })),
          technicalStatus: technical.status,
          inlineSummaryLength: inlineSummary.length,
          technicalSections: sectionSummary,
          issues: technical.issues,
        },
        null,
        2,
      ),
    );
  },
  60_000,
);

liveIt(
  "reads ZHIPU and CXMT daily bars with their HK/CN identities and indicators",
  async () => {
    const provider = createDefaultTradfiPerpetualProvider();
    const expectedMarkets = {
      ZHIPU: {
        underlyingMarket: "HK_EQUITY",
        instrumentClass: "hk_equity_perpetual",
      },
      CXMT: {
        underlyingMarket: "CN_EQUITY",
        instrumentClass: "cn_equity_perpetual",
      },
    } as const;
    const acceptance: Array<Record<string, unknown>> = [];

    for (const [symbol, expectedIdentity] of Object.entries(expectedMarkets)) {
      const query = normalizeTradfiPerpetualInput({
        user_query: `分析 Binance ${symbol} 股票永续最近30根日K线`,
        action: "technical_analysis_input",
        symbol,
        interval: "1d",
        limit: 30,
      });
      const result = enrichTradfiPerpetualResultWithAnalytics(query, await provider.getData(query));
      const records = result.sections.flatMap((section) => section.records);
      const snapshot = records.find((record) => record.dataType === "snapshot");
      const bars = records.filter((record) => record.dataType === "trade_ohlcv");
      const indicatorSection = result.sections.find(
        (section) => section.dataType === "technical_indicators",
      );
      const indicators = records.find((record) => record.dataType === "technical_indicators");

      expect(snapshot).toMatchObject({
        venueSymbol: `${symbol}USDT`,
        underlyingType: expectedIdentity.underlyingMarket,
        underlyingMarket: expectedIdentity.underlyingMarket,
        instrumentClass: expectedIdentity.instrumentClass,
        quoteAsset: "USDT",
        isCashEquity: false,
      });
      expect(bars.length).toBeGreaterThan(0);
      expect(indicatorSection).toBeDefined();
      if (symbol === "CXMT" && !indicators) {
        expect(indicatorSection).toMatchObject({
          status: "partial",
          records: [],
          issues: [
            {
              code: "PARTIAL_DATA",
              message: "No closed trade_ohlcv bars were available for deterministic indicators.",
            },
          ],
        });
      } else {
        expect(indicators).toMatchObject({
          venueSymbol: `${symbol}USDT`,
          underlyingMarket: expectedIdentity.underlyingMarket,
          receivedBarCount: bars.length,
        });
      }

      acceptance.push({
        symbol,
        status: result.status,
        barCount: bars.length,
        market: snapshot?.underlyingMarket,
        instrumentClass: snapshot?.instrumentClass,
        calculatedIndicators: indicators?.calculatedIndicators,
        dataSufficiency: indicators?.dataSufficiency,
        indicatorIssue: indicatorSection?.issues?.[0]?.message,
      });
    }

    console.info(JSON.stringify({ hkCnAcceptance: acceptance }, null, 2));
  },
  60_000,
);
