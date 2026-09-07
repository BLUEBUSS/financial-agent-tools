import type { AgentToolApi } from "../runtime/plugin-api.js";
import { describe, expect, it, vi } from "vitest";
import { FixtureXPostProvider } from "./provider.js";
import { DEFAULT_X_SOURCES } from "./sources.js";
import { createMarketPulseTool, type MarketPulseWorkspace } from "./tool.js";
import type { XPostProvider } from "./types.js";

type MarketPulseTool = ReturnType<ReturnType<typeof createMarketPulseTool>>;

function createMemoryWorkspace() {
  const files = new Map<string, string>();
  const service = {
    files,
    async readFile(_agentId: string, filePath: string) {
      const content = files.get(filePath);
      if (content === undefined) throw new Error("ENOENT");
      return { content, mimeType: "text/markdown", size: content.length, updatedAt: Date.now() };
    },
    async writeFile(_agentId: string, filePath: string, content: string) {
      files.set(filePath, content);
      return { success: true, path: filePath, size: content.length, updatedAt: Date.now() };
    },
  };
  return service;
}

function createTool(
  service: ReturnType<typeof createMemoryWorkspace>,
  provider: XPostProvider = new FixtureXPostProvider(),
): MarketPulseTool {
  const api = {
    logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
  } as unknown as AgentToolApi;
  return createMarketPulseTool(api, {
    provider,
    sources: DEFAULT_X_SOURCES,
    workspace: service as unknown as MarketPulseWorkspace,
    workspaceDirectory: "AI产业链/_market-pulse",
    now: () => new Date("2026-08-16T12:00:00.000Z"),
  })({ agentId: "main" });
}

function parseResult(result: Awaited<ReturnType<MarketPulseTool["execute"]>>) {
  const text = result.content?.[0];
  if (!text || text.type !== "text") throw new Error("tool did not return text");
  return JSON.parse(text.text) as Record<string, unknown>;
}

describe("market_pulse tool", () => {
  it("syncs fixture signals and projects a clean latest file into the workspace", async () => {
    const service = createMemoryWorkspace();
    const tool = createTool(service);

    const result = parseResult(await tool.execute("sync", { action: "sync" }));

    expect(result.status).toBe("synced");
    expect(result.signal_count).toBeGreaterThanOrEqual(3);
    expect(service.files.has("AI产业链/_market-pulse/latest.md")).toBe(true);
    expect(service.files.has("AI产业链/_market-pulse/.state/signals.json")).toBe(true);

    const status = parseResult(await tool.execute("status", { action: "status" }));
    expect(status.last_sync).toBe("2026-08-16T12:00:00.000Z");
  });

  it("returns current research context and writes a three-day digest", async () => {
    const service = createMemoryWorkspace();
    const tool = createTool(service);
    await tool.execute("sync", { action: "sync" });

    const context = parseResult(await tool.execute("context", { action: "context" }));
    const digest = parseResult(await tool.execute("digest", { action: "digest" }));

    expect(context.status).toBe("ready");
    expect(String(context.context)).toContain("X 金融情报");
    expect(digest.status).toBe("digest_written");
    expect(String(digest.path)).toMatch(/AI产业链\/\_market-pulse\/digests\/.*\.md$/);
  });

  it("uses the requested lookback window in the digest filename", async () => {
    const service = createMemoryWorkspace();
    const tool = createTool(service);
    await tool.execute("sync", { action: "sync" });

    const digest = parseResult(
      await tool.execute("digest", { action: "digest", lookback_days: 7 }),
    );

    expect(digest.path).toBe("AI产业链/_market-pulse/digests/2026-08-09_to_2026-08-16.md");
  });

  it("persists full X Articles and reports raw versus accepted counts", async () => {
    const service = createMemoryWorkspace();
    const articleBody =
      "Blackwell GPU demand and AI data-center investment continue to scale.\n\n" +
      "This complete Article body must remain available in the research workspace.";
    const provider: XPostProvider = {
      async listRecentPosts() {
        return [
          {
            postId: "article-1",
            authorId: "jensen-user",
            handle: "JensenHuang",
            displayName: "Jensen Huang",
            sourceRole: "executive",
            createdAt: "2026-08-11T08:00:00.000Z",
            collectedAt: "2026-08-16T12:00:00.000Z",
            text: "https://t.co/article",
            article: {
              title: "AI Factory Compute Is Becoming an Investable Asset Class",
              previewText: "A new financing model for compute infrastructure.",
              plainText: articleBody,
            },
            url: "https://x.com/JensenHuang/status/article-1",
            isReply: false,
            isQuote: false,
            isRepost: false,
          },
          {
            postId: "noise-1",
            authorId: "jensen-user",
            handle: "JensenHuang",
            displayName: "Jensen Huang",
            sourceRole: "executive",
            createdAt: "2026-08-10T08:00:00.000Z",
            collectedAt: "2026-08-16T12:00:00.000Z",
            text: "A personal update without financial relevance.",
            url: "https://x.com/JensenHuang/status/noise-1",
            isReply: false,
            isQuote: false,
            isRepost: false,
          },
        ];
      },
    };
    const tool = createTool(service, provider);

    const result = parseResult(await tool.execute("sync", { action: "sync" }));
    const articlePath = "AI产业链/_market-pulse/articles/article-1.md";

    expect(result).toMatchObject({
      fetched_count: 2,
      accepted_count: 1,
      discarded_count: 1,
      article_count: 1,
      article_files: [articlePath],
    });
    expect(service.files.get(articlePath)).toContain(articleBody);
    expect(service.files.get("AI产业链/_market-pulse/latest.md")).toContain(articlePath);
  });

  it("reads and saves one X Article directly from its URL", async () => {
    const service = createMemoryWorkspace();
    const articleBody = "Blackwell GPU demand is accelerating across AI data centers.";
    const provider: XPostProvider = {
      async listRecentPosts() {
        return [];
      },
      async getPost(postId) {
        expect(postId).toBe("2086934705207959965");
        return {
          postId,
          authorId: "jensen-user",
          handle: "jensenhuang",
          displayName: "Jensen Huang",
          sourceRole: "executive",
          createdAt: "2026-08-11T08:00:00.000Z",
          collectedAt: "2026-08-16T12:00:00.000Z",
          text: "https://t.co/article",
          article: {
            title: "AI Factory Compute Is Becoming an Investable Asset Class",
            plainText: articleBody,
          },
          url: `https://x.com/JensenHuang/status/${postId}`,
          isReply: false,
          isQuote: false,
          isRepost: false,
        };
      },
    };
    const tool = createTool(service, provider);

    const result = parseResult(
      await tool.execute("read-article", {
        action: "read_article",
        post_url_or_id: "https://x.com/JensenHuang/status/2086934705207959965",
      }),
    );
    const articlePath = "AI产业链/_market-pulse/articles/2086934705207959965.md";

    expect(result).toMatchObject({
      status: "article_saved",
      article_title: "AI Factory Compute Is Becoming an Investable Asset Class",
      article_path: articlePath,
      article_character_count: articleBody.length,
      full_text_available: true,
      next_step: {
        action: "read_workspace_file",
        path: articlePath,
      },
    });
    expect(service.files.get(articlePath)).toContain(articleBody);
    expect(service.files.get("AI产业链/_market-pulse/latest.md")).toContain(articlePath);
  });
});
