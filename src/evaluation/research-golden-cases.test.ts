import { describe, expect, it } from "vitest";
import {
  RESEARCH_GOLDEN_CASES,
  evaluateResearchGoldenRouting,
  inferResearchTools,
} from "./research-golden-cases.js";

describe("financial research workflow golden set", () => {
  it("contains eight decision-grade workflows across US, macro, TradFi perpetual, and crypto", () => {
    expect(RESEARCH_GOLDEN_CASES).toHaveLength(8);
    expect(new Set(RESEARCH_GOLDEN_CASES.map((testCase) => testCase.domain))).toEqual(
      new Set(["us-equity", "macro-cross-asset", "tradfi-basis", "crypto-multi-signal"]),
    );
  });

  it.each(RESEARCH_GOLDEN_CASES)("$id routes to the required domain tools", (testCase) => {
    expect(inferResearchTools(testCase.userQuery)).toEqual(new Set(testCase.requiredTools));
    expect(testCase.qualityGates).toContain("source-citations");
    expect(testCase.fallbackPolicy.length).toBeGreaterThan(0);
  });

  it("meets the deterministic multi-tool routing gate", () => {
    expect(evaluateResearchGoldenRouting()).toEqual({
      caseCount: 8,
      exactMatchCount: 8,
      exactMatchRate: 1,
      toolPrecision: 1,
      toolRecall: 1,
    });
  });
});
