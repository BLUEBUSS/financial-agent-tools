import { describe, expect, it } from "vitest";
import { deriveResearchSignal } from "./signals.js";
import type { XPostRecord } from "./types.js";

const post: XPostRecord = {
  postId: "jensen-1",
  authorId: "jensen-user",
  handle: "JensenHuang",
  displayName: "Jensen Huang",
  sourceRole: "executive",
  createdAt: "2026-08-16T08:00:00.000Z",
  collectedAt: "2026-08-16T08:01:00.000Z",
  text: "Blackwell demand remains strong as inference workloads scale across data centers.",
  url: "https://x.com/JensenHuang/status/1",
  isReply: false,
  isQuote: false,
  isRepost: false,
};

describe("deriveResearchSignal", () => {
  it("turns a relevant post into a financial research signal with provenance", () => {
    const signal = deriveResearchSignal(post);

    expect(signal).toMatchObject({
      sourcePostIds: ["jensen-1"],
      sourceRole: "executive",
      evidenceLevel: "expert_opinion",
      stance: "bullish",
      relatedAssets: ["NVDA"],
    });
    expect(signal.industryChainNodes).toEqual(
      expect.arrayContaining(["GPU", "data-center", "inference"]),
    );
    expect(signal.catalysts).toEqual(expect.arrayContaining(["Blackwell demand"]));
  });

  it("marks unsupported posts as low-confidence commentary instead of facts", () => {
    const signal = deriveResearchSignal({
      ...post,
      postId: "opinion-1",
      text: "The market may reprice AI infrastructure next quarter.",
    });

    expect(signal.evidenceLevel).toBe("expert_opinion");
    expect(signal.stance).toBe("neutral");
    expect(signal.confidence).toBeLessThan(0.7);
  });

  it("derives Article signals from the full body but keeps the claim bounded", () => {
    const plainText = [
      "Blackwell GPU demand is accelerating across AI data centers.",
      "NVIDIA compute infrastructure is becoming an investable asset class.",
      "Capital expenditure and inference demand are the next catalysts.",
      "x".repeat(2_000),
    ].join(" ");
    const signal = deriveResearchSignal({
      ...post,
      postId: "article-1",
      text: "https://t.co/article",
      article: {
        title: "AI factory compute as an investable asset class",
        previewText: "A new financing model for data-center infrastructure.",
        plainText,
      },
    });

    expect(signal).toMatchObject({
      relatedAssets: ["NVDA"],
      article: {
        title: "AI factory compute as an investable asset class",
        characterCount: plainText.length,
      },
    });
    expect(signal.industryChainNodes).toEqual(
      expect.arrayContaining(["GPU", "data-center", "inference"]),
    );
    expect(signal.catalysts).toEqual(
      expect.arrayContaining(["Blackwell demand", "inference demand"]),
    );
    expect(signal.claim).toContain("AI factory compute as an investable asset class");
    expect(signal.claim.length).toBeLessThanOrEqual(700);
    expect(signal.claim).not.toBe(plainText);
  });
});
