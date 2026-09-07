import { describe, expect, it } from "vitest";
import { syncXResearchSignals } from "./pipeline.js";
import { DEFAULT_X_SOURCES } from "./sources.js";
import type { XPostRecord, XPostProvider } from "./types.js";

function makePost(postId: string, text: string): XPostRecord {
  return {
    postId,
    authorId: "elon-user",
    handle: "elonmusk",
    displayName: "Elon Musk",
    sourceRole: "executive",
    createdAt: "2026-08-16T08:00:00.000Z",
    collectedAt: "2026-08-16T08:01:00.000Z",
    text,
    url: `https://x.com/elonmusk/status/${postId}`,
    isReply: false,
    isQuote: false,
    isRepost: false,
  };
}

describe("syncXResearchSignals", () => {
  it("deduplicates provider posts and returns only research signals", async () => {
    const provider: XPostProvider = {
      async listRecentPosts() {
        return [
          makePost("1", "AI inference demand is accelerating in data centers."),
          makePost("1", "AI inference demand is accelerating in data centers."),
          makePost("2", "I enjoyed a quiet walk today."),
        ];
      },
    };

    const result = await syncXResearchSignals({
      provider,
      sources: DEFAULT_X_SOURCES,
      since: new Date("2026-08-15T00:00:00.000Z"),
    });

    expect(result.posts).toHaveLength(1);
    expect(result.signals).toHaveLength(1);
    expect(result.signals[0]?.sourcePostIds).toEqual(["1"]);
    expect(result.fetchedCount).toBe(3);
    expect(result.acceptedCount).toBe(1);
    expect(result.discardedCount).toBe(2);
    expect(result.articleCount).toBe(0);
  });
});
