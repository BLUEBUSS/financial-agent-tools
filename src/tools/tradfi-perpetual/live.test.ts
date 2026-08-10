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
    expect(inlineSummary).toContain("do not use exec/Python");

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
