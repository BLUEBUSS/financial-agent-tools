import { afterEach, describe, expect, it, vi } from "vitest";
import { XMarketPulseScheduler } from "./scheduler.js";

describe("XMarketPulseScheduler", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("runs an immediate sync, polls on its own interval, and writes digest independently", async () => {
    vi.useFakeTimers();
    const sync = vi.fn(async () => {});
    const digest = vi.fn(async () => {});
    const scheduler = new XMarketPulseScheduler({
      sync,
      digest,
      pollIntervalMs: 60_000,
      digestIntervalMs: 180_000,
    });

    scheduler.start();
    await Promise.resolve();
    expect(sync).toHaveBeenCalledTimes(1);
    expect(digest).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(60_000);
    expect(sync).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(120_000);
    expect(digest).toHaveBeenCalledTimes(1);

    scheduler.stop();
    await vi.advanceTimersByTimeAsync(180_000);
    expect(sync).toHaveBeenCalledTimes(4);
    expect(digest).toHaveBeenCalledTimes(1);
  });

  it("does not create duplicate timers when started twice", () => {
    vi.useFakeTimers();
    const sync = vi.fn(async () => {});
    const scheduler = new XMarketPulseScheduler({
      sync,
      digest: vi.fn(async () => {}),
      pollIntervalMs: 60_000,
      digestIntervalMs: 180_000,
    });

    scheduler.start();
    scheduler.start();
    expect(sync).toHaveBeenCalledTimes(1);
  });
});
