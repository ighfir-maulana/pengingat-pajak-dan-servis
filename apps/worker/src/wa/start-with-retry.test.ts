import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { startWithRetry } from "./start-with-retry";

describe("startWithRetry", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("mencoba lagi sampai berhasil", async () => {
    const start = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error("db"))
      .mockRejectedValueOnce(new Error("db"))
      .mockResolvedValue("ok");
    const onStarted = vi.fn();
    const onError = vi.fn();
    const onDownForLong = vi.fn();
    startWithRetry({ start, onStarted, onError, onDownForLong });

    await vi.advanceTimersByTimeAsync(3000);
    expect(start).toHaveBeenCalledTimes(3);
    expect(onError.mock.calls.map((call) => call[1] as number)).toEqual([
      1000, 2000,
    ]);
    expect(onStarted).toHaveBeenCalledExactlyOnceWith("ok");

    await vi.advanceTimersByTimeAsync(10 * 60 * 1000);
    expect(start).toHaveBeenCalledTimes(3);
    expect(onDownForLong).not.toHaveBeenCalled();
  });

  it("memberi peringatan sekali bila gagal terus", async () => {
    const onDownForLong = vi.fn();
    const handle = startWithRetry({
      start: () => Promise.reject(new Error("db")),
      onStarted: vi.fn(),
      onError: vi.fn(),
      onDownForLong,
    });
    await vi.advanceTimersByTimeAsync(20 * 60 * 1000);
    expect(onDownForLong).toHaveBeenCalledTimes(1);
    handle.stop();
  });

  it("berhenti mencoba setelah stop", async () => {
    const start = vi.fn(() => Promise.reject(new Error("db")));
    const handle = startWithRetry({
      start,
      onStarted: vi.fn(),
      onError: vi.fn(),
    });
    await vi.advanceTimersByTimeAsync(0);
    handle.stop();
    await vi.advanceTimersByTimeAsync(10 * 60 * 1000);
    expect(start).toHaveBeenCalledTimes(1);
  });
});
