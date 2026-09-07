import { describe, expect, it } from "vitest";
import { buildDemoKlineSpec } from "./fixture.js";
import { buildScenarioPaths } from "./scenarios.js";

describe("K-line scenario paths", () => {
  it("creates four ten-day trend prototypes without presenting them as future candles", () => {
    const spec = buildDemoKlineSpec();
    const scenarios = buildScenarioPaths(spec.candles, spec.instrument);

    expect(scenarios).toHaveLength(4);
    expect(scenarios.map((scenario) => scenario.id)).toEqual([
      "range",
      "range_then_rally",
      "rally",
      "pullback",
    ]);
    expect(scenarios.every((scenario) => scenario.forecastOnly)).toBe(true);
    expect(scenarios.every((scenario) => scenario.horizonTradingDays === 10)).toBe(true);
    expect(scenarios.every((scenario) => scenario.points.length === 10)).toBe(true);
    expect(scenarios.every((scenario) => scenario.band.length === 10)).toBe(true);
    expect(
      scenarios.every((scenario) =>
        scenario.band.every(
          (point, index) =>
            point.timestamp === scenario.points[index]?.timestamp &&
            point.lower <= scenario.points[index]!.price &&
            point.upper >= scenario.points[index]!.price,
        ),
      ),
    ).toBe(true);
    expect(scenarios[0]?.trigger).toContain("区间");
    expect(scenarios[2]?.trigger).toContain("阻力");
    expect(scenarios[3]?.invalidatedBy).toContain("支撑");
    expect(
      scenarios.every((scenario) => scenario.points[0]?.timestamp > spec.provenance.asOf),
    ).toBe(true);
  });

  it("normalizes explainable technical-signal probabilities to exactly one", () => {
    const spec = buildDemoKlineSpec();
    const scenarios = buildScenarioPaths(spec.candles, spec.instrument);

    expect(scenarios.reduce((sum, scenario) => sum + (scenario.probability ?? 0), 0)).toBe(1);
    expect(scenarios.every((scenario) => scenario.probabilityStatus === "heuristic")).toBe(true);
    expect(
      scenarios.every((scenario) => scenario.probabilityMethod === "deterministic-signals-v1"),
    ).toBe(true);
    expect(
      scenarios.every((scenario) => scenario.probabilityScope === "technical_signals_only"),
    ).toBe(true);
    expect(scenarios.every((scenario) => (scenario.scoreFactors?.length ?? 0) >= 4)).toBe(true);
    expect(
      scenarios.every((scenario) => scenario.evidence.some((item) => item.includes("启发式"))),
    ).toBe(true);
  });

  it("uses provenance-bearing research evidence to transparently adjust scenario weights", () => {
    const spec = buildDemoKlineSpec();
    const technicalOnly = buildScenarioPaths(spec.candles, spec.instrument);
    const withBullishEvidence = buildScenarioPaths(spec.candles, spec.instrument, [
      {
        id: "earnings-guidance-1",
        kind: "event",
        direction: "bullish",
        confidence: 0.9,
        summary: "管理层指引显著高于市场预期",
        source: "company-filing",
        asOf: spec.provenance.asOf,
      },
      {
        id: "channel-check-1",
        kind: "fundamental",
        direction: "bullish",
        confidence: 0.8,
        summary: "核心业务需求改善",
        source: "research-note",
        asOf: spec.provenance.asOf,
      },
    ]);
    const upsideProbability = (scenarios: typeof technicalOnly) =>
      scenarios
        .filter((scenario) => scenario.id === "range_then_rally" || scenario.id === "rally")
        .reduce((sum, scenario) => sum + (scenario.probability ?? 0), 0);

    expect(upsideProbability(withBullishEvidence)).toBeGreaterThan(
      upsideProbability(technicalOnly),
    );
    expect(
      withBullishEvidence.reduce((sum, scenario) => sum + (scenario.probability ?? 0), 0),
    ).toBe(1);
    expect(
      withBullishEvidence.every(
        (scenario) => scenario.probabilityScope === "technical_and_research_evidence",
      ),
    ).toBe(true);
    expect(
      withBullishEvidence.some((scenario) =>
        scenario.researchContributions.some(
          (contribution) => contribution.evidenceId === "earnings-guidance-1",
        ),
      ),
    ).toBe(true);
    expect(
      withBullishEvidence.every(
        (scenario) =>
          scenario.evidence.some((item) => item.includes("技术信号与投研证据")) &&
          scenario.evidence.every((item) => !item.includes("仅基于量价技术信号")),
      ),
    ).toBe(true);
  });

  it("ignores research evidence dated after the market-data as-of boundary", () => {
    const spec = buildDemoKlineSpec();
    const technicalOnly = buildScenarioPaths(spec.candles, spec.instrument);
    const withFutureEvidence = buildScenarioPaths(spec.candles, spec.instrument, [
      {
        id: "future-event-1",
        kind: "event",
        direction: "bullish",
        confidence: 1,
        summary: "行情截止日之后才发生的事件",
        source: "future-source",
        asOf: "2027-01-01",
      },
    ]);

    expect(withFutureEvidence.map((scenario) => scenario.probability)).toEqual(
      technicalOnly.map((scenario) => scenario.probability),
    );
    expect(
      withFutureEvidence.every(
        (scenario) =>
          scenario.probabilityScope === "technical_signals_only" &&
          scenario.researchContributions.length === 0,
      ),
    ).toBe(true);
  });

  it("does not fabricate probabilities when the history is insufficient", () => {
    const spec = buildDemoKlineSpec();
    const scenarios = buildScenarioPaths(spec.candles.slice(-12), spec.instrument);

    expect(scenarios).toHaveLength(4);
    expect(scenarios.every((scenario) => scenario.probability === null)).toBe(true);
    expect(scenarios.every((scenario) => scenario.probabilityStatus === "insufficient_data")).toBe(
      true,
    );
    expect(
      scenarios.every((scenario) => scenario.evidence.some((item) => item.includes("样本不足"))),
    ).toBe(true);
  });
});
