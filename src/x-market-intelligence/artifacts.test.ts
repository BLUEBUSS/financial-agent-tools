import { describe, expect, it } from "vitest";
import {
  buildMarketPulseDigest,
  formatMarketPulseContext,
  formatXArticleMarkdown,
} from "./artifacts.js";
import type { ResearchSignal, XPostRecord } from "./types.js";

const signal: ResearchSignal = {
  signalId: "x:1",
  sourcePostIds: ["1"],
  sourceRole: "executive",
  sourceHandle: "jensenhuang",
  sourceUrl: "https://x.com/JensenHuang/status/1",
  createdAt: "2026-08-16T08:00:00.000Z",
  claim: "Blackwell demand remains strong as inference workloads scale across data centers.",
  signalKind: "catalyst",
  relatedAssets: ["NVDA"],
  industryChainNodes: ["GPU", "data-center", "inference"],
  stance: "bullish",
  timeHorizon: "medium_term",
  catalysts: ["Blackwell demand"],
  risks: [],
  verificationPoints: ["核对后续财报、订单、资本开支或官方指引"],
  evidenceLevel: "expert_opinion",
  confidence: 0.68,
};

describe("market pulse artifacts", () => {
  it("formats a bounded Agent context with provenance and evidence caveat", () => {
    const context = formatMarketPulseContext([signal], 4_000);

    expect(context).toContain("NVDA");
    expect(context).toContain("https://x.com/JensenHuang/status/1");
    expect(context).toContain("expert_opinion");
    expect(context).toContain("不能替代财报、公告或原始数据");
    expect(context.length).toBeLessThanOrEqual(4_000);
  });

  it("builds a three-day digest that separates signals from final conclusions", () => {
    const digest = buildMarketPulseDigest([signal], {
      from: "2026-08-13T00:00:00.000Z",
      to: "2026-08-16T23:59:59.999Z",
    });

    expect(digest).toContain("X 金融情报三日摘要");
    expect(digest).toContain("Blackwell demand");
    expect(digest).toContain("待核验");
    expect(digest).toContain("长期研究结论仍需用户确认");
  });

  it("formats a complete X Article as a provenance-preserving workspace file", () => {
    const articlePost: XPostRecord = {
      postId: "article-1",
      authorId: "jensen-user",
      handle: "jensenhuang",
      displayName: "Jensen Huang",
      sourceRole: "executive",
      createdAt: "2026-08-11T08:00:00.000Z",
      collectedAt: "2026-08-11T08:01:00.000Z",
      text: "https://t.co/article",
      article: {
        title: "AI Factory Compute Is Becoming an Investable Asset Class",
        previewText: "A new model for financing compute infrastructure.",
        plainText: "This is the complete Article body.\n\nIt must be preserved without truncation.",
      },
      url: "https://x.com/JensenHuang/status/article-1",
      isReply: false,
      isQuote: false,
      isRepost: false,
    };

    const markdown = formatXArticleMarkdown(articlePost);

    expect(markdown).toContain("# AI Factory Compute Is Becoming an Investable Asset Class");
    expect(markdown).toContain("Jensen Huang (@jensenhuang)");
    expect(markdown).toContain("https://x.com/JensenHuang/status/article-1");
    expect(markdown).toContain(articlePost.article?.plainText);
    expect(markdown).toContain("完整正文");
  });

  it("points bounded Agent context to the full Article workspace file", () => {
    const context = formatMarketPulseContext([
      {
        ...signal,
        article: {
          title: "AI Factory Compute Is Becoming an Investable Asset Class",
          previewText: "A new model for financing compute infrastructure.",
          characterCount: 7_551,
          workspacePath: "AI产业链/_market-pulse/articles/article-1.md",
        },
      },
    ]);

    expect(context).toContain("AI Factory Compute Is Becoming an Investable Asset Class");
    expect(context).toContain("7,551");
    expect(context).toContain("AI产业链/_market-pulse/articles/article-1.md");
  });
});
