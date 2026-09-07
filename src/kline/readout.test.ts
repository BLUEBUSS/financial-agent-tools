import { describe, expect, it } from "vitest";
import { createPendingChartReadout } from "./readout.js";

describe("chart screenshot readout contract", () => {
  it("keeps uncertain visual extraction explicit instead of inventing prices", () => {
    const readout = createPendingChartReadout("upload-123", ["symbol", "timeframe"]);

    expect(readout.schemaVersion).toBe("chart-readout.v1");
    expect(readout.source).toEqual({ kind: "image", fileId: "upload-123" });
    expect(readout.verification.status).toBe("not_available");
    expect(readout.missingInformation).toEqual(["symbol", "timeframe"]);
    expect(readout.levels).toEqual([]);
    expect(readout.candidatePatterns).toEqual([]);
  });
});
