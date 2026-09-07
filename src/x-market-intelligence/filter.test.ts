import { describe, expect, it } from "vitest";
import { filterResearchPosts } from "./filter.js";
import { DEFAULT_X_SOURCES } from "./sources.js";
import type { XPostRecord } from "./types.js";

function post(overrides: Partial<XPostRecord> = {}): XPostRecord {
  return {
    postId: "post-1",
    authorId: "user-1",
    handle: "elonmusk",
    displayName: "Elon Musk",
    sourceRole: "executive",
    createdAt: "2026-08-16T08:00:00.000Z",
    collectedAt: "2026-08-16T08:01:00.000Z",
    text: "AI inference demand is accelerating across data centers and GPUs.",
    url: "https://x.com/elonmusk/status/1",
    isReply: false,
    isQuote: false,
    isRepost: false,
    ...overrides,
  };
}

describe("filterResearchPosts", () => {
  it("keeps original posts with financial research relevance", () => {
    const result = filterResearchPosts([post()], DEFAULT_X_SOURCES);

    expect(result).toHaveLength(1);
    expect(result[0]?.postId).toBe("post-1");
  });

  it("drops replies, quotes, reposts and unrelated posts", () => {
    const result = filterResearchPosts(
      [
        post({ postId: "reply", isReply: true }),
        post({ postId: "quote", isQuote: true }),
        post({ postId: "repost", isRepost: true }),
        post({ postId: "noise", text: "I enjoyed a quiet walk today." }),
      ],
      DEFAULT_X_SOURCES,
    );

    expect(result).toEqual([]);
  });

  it("applies the configured topic scope to Elon Musk posts", () => {
    const result = filterResearchPosts(
      [
        post({ postId: "robotics", text: "The next robot fleet needs more inference compute." }),
        post({ postId: "politics", text: "A political slogan without market implications." }),
      ],
      DEFAULT_X_SOURCES,
    );

    expect(result.map((item) => item.postId)).toEqual(["robotics"]);
  });

  it("keeps an X Article when the wrapper post only contains a short URL", () => {
    const result = filterResearchPosts(
      [
        post({
          postId: "article-1",
          handle: "JensenHuang",
          displayName: "Jensen Huang",
          text: "https://t.co/article",
          article: {
            title: "AI factory compute is becoming an investable asset class",
            previewText: "Data-center infrastructure enters a new financing phase.",
            plainText:
              "Blackwell GPU demand is scaling alongside AI data-center capital expenditure.",
          },
        }),
      ],
      DEFAULT_X_SOURCES,
    );

    expect(result).toHaveLength(1);
    expect(result[0]?.postId).toBe("article-1");
  });
});
