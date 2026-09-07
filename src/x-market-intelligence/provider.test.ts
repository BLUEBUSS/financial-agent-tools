import { describe, expect, it, vi } from "vitest";
import { FixtureXPostProvider, XApiPostProvider } from "./provider.js";
import { DEFAULT_X_SOURCES } from "./sources.js";

describe("X post providers", () => {
  it("ships a deterministic fixture provider for local demo validation", async () => {
    const provider = new FixtureXPostProvider();
    const posts = await provider.listRecentPosts({ sources: DEFAULT_X_SOURCES });

    expect(posts.length).toBeGreaterThanOrEqual(3);
    expect(new Set(posts.map((post) => post.handle))).toEqual(
      new Set(["elonmusk", "xiaomustock", "jensenhuang"]),
    );
  });

  it("maps the official REST response and excludes replies and reposts", async () => {
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/users/by/username/")) {
        return new Response(
          JSON.stringify({ data: { id: "user-1", name: "Jensen Huang", username: "JensenHuang" } }),
          {
            status: 200,
            headers: { "content-type": "application/json" },
          },
        );
      }
      return new Response(
        JSON.stringify({
          data: [
            {
              id: "post-1",
              text: "Blackwell demand remains strong.",
              author_id: "user-1",
              created_at: "2026-08-16T08:00:00.000Z",
              conversation_id: "post-1",
              public_metrics: { like_count: 3 },
            },
          ],
          includes: { users: [{ id: "user-1", name: "Jensen Huang", username: "JensenHuang" }] },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    });

    const provider = new XApiPostProvider({ bearerToken: "test-token", fetchImpl });
    const posts = await provider.listRecentPosts({ sources: [DEFAULT_X_SOURCES[2]] });
    const tweetsUrl = String(fetchImpl.mock.calls[1]?.[0]);
    const parsed = new URL(tweetsUrl);

    expect(parsed.searchParams.get("exclude")).toBe("replies,retweets");
    expect(parsed.searchParams.get("max_results")).toBe("5");
    expect(posts[0]).toMatchObject({
      postId: "post-1",
      handle: "jensenhuang",
      isReply: false,
      isQuote: false,
      isRepost: false,
    });
  });

  it("requests and maps the full X Article payload", async () => {
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/users/by/username/")) {
        return new Response(
          JSON.stringify({ data: { id: "user-1", name: "Jensen Huang", username: "JensenHuang" } }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      return new Response(
        JSON.stringify({
          data: [
            {
              id: "article-post-1",
              text: "https://t.co/article",
              author_id: "user-1",
              created_at: "2026-08-11T08:00:00.000Z",
              conversation_id: "article-post-1",
              article: {
                title: "NVIDIA AI Factory Compute Is Becoming an Investable Asset Class",
                preview_text: "Today, we announced partnerships with leading asset managers.",
                plain_text:
                  "AI factory compute is becoming an investable asset class. Blackwell demand and data-center investment continue to scale.",
              },
              article_title: {
                title: "NVIDIA AI Factory Compute Is Becoming an Investable Asset Class",
              },
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    });

    const provider = new XApiPostProvider({ bearerToken: "test-token", fetchImpl });
    const posts = await provider.listRecentPosts({ sources: [DEFAULT_X_SOURCES[2]] });
    const tweetsUrl = new URL(String(fetchImpl.mock.calls[1]?.[0]));

    expect(tweetsUrl.searchParams.get("tweet.fields")).toContain("article");
    expect(tweetsUrl.searchParams.get("tweet.fields")).toContain("article_title");
    expect(posts[0]).toMatchObject({
      postId: "article-post-1",
      text: "https://t.co/article",
      article: {
        title: "NVIDIA AI Factory Compute Is Becoming an Investable Asset Class",
        previewText: "Today, we announced partnerships with leading asset managers.",
        plainText:
          "AI factory compute is becoming an investable asset class. Blackwell demand and data-center investment continue to scale.",
      },
    });
  });

  it("reads one configured-source Article directly by post id", async () => {
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      expect(url.pathname).toBe("/2/tweets/article-post-1");
      expect(url.searchParams.get("tweet.fields")).toContain("article");
      expect(url.searchParams.get("expansions")).toBe("author_id");
      return new Response(
        JSON.stringify({
          data: {
            id: "article-post-1",
            text: "https://t.co/article",
            author_id: "user-1",
            created_at: "2026-08-11T08:00:00.000Z",
            article: {
              title: "AI Factory Compute Is Becoming an Investable Asset Class",
              plain_text: "Full Article body about Blackwell GPU and AI data centers.",
            },
          },
          includes: {
            users: [{ id: "user-1", name: "Jensen Huang", username: "JensenHuang" }],
          },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    });

    const provider = new XApiPostProvider({ bearerToken: "test-token", fetchImpl });
    const post = await provider.getPost("article-post-1", DEFAULT_X_SOURCES);

    expect(post).toMatchObject({
      postId: "article-post-1",
      handle: "jensenhuang",
      article: {
        title: "AI Factory Compute Is Becoming an Investable Asset Class",
        plainText: "Full Article body about Blackwell GPU and AI data centers.",
      },
    });
  });

  it("fails closed when the official provider has no bearer token", () => {
    expect(() => new XApiPostProvider({ bearerToken: "" })).toThrow(/bearer token/i);
  });
});
