import { describe, expect, it } from "vitest";

import { createRateLimiter } from "./rate-limiter";

describe("createRateLimiter", () => {
  it("pesan pertama langsung, berikutnya menunggu 30-60 detik", async () => {
    let time = 0;
    const sleeps: number[] = [];
    const limiter = createRateLimiter({
      minDelayMs: 30_000,
      maxDelayMs: 60_000,
      dailyCap: 5,
      now: () => time,
      random: () => 0.5,
      sleep: async (ms) => {
        sleeps.push(ms);
        time += ms;
      },
      today: () => "2026-10-23",
    });

    await limiter.waitForSlot();
    expect(sleeps).toEqual([]);

    limiter.recordSent();
    await limiter.waitForSlot();
    expect(sleeps).toEqual([45_000]);

    limiter.recordSent();
    await limiter.waitForSlot();
    expect(sleeps).toEqual([45_000, 45_000]);
  });

  it("jeda selalu dalam rentang min/max", async () => {
    for (const value of [0, 0.999]) {
      let time = 0;
      const sleeps: number[] = [];
      const limiter = createRateLimiter({
        minDelayMs: 30_000,
        maxDelayMs: 60_000,
        dailyCap: 1,
        now: () => time,
        random: () => value,
        sleep: async (ms) => {
          sleeps.push(ms);
          time += ms;
        },
        today: () => "2026-10-23",
      });

      limiter.recordSent();
      await limiter.waitForSlot();
      expect(sleeps[0]).toBeGreaterThanOrEqual(30_000);
      expect(sleeps[0]).toBeLessThanOrEqual(60_000);
    }
  });

  it("menghentikan pengiriman setelah kuota harian dan reset besok", () => {
    let day = "2026-10-23";
    const limiter = createRateLimiter({
      minDelayMs: 1000,
      maxDelayMs: 2000,
      dailyCap: 2,
      now: () => 0,
      sleep: async () => {},
      today: () => day,
    });

    expect(limiter.canSend()).toBe(true);
    limiter.recordSent();
    limiter.recordSent();
    expect(limiter.sentToday()).toBe(2);
    expect(limiter.canSend()).toBe(false);

    day = "2026-10-24";
    expect(limiter.sentToday()).toBe(0);
    expect(limiter.canSend()).toBe(true);
  });

  it("indikator mengetik 1-3 detik", async () => {
    const sleeps: number[] = [];
    const limiter = createRateLimiter({
      minDelayMs: 30_000,
      maxDelayMs: 60_000,
      dailyCap: 1,
      random: () => 0.5,
      sleep: async (ms) => {
        sleeps.push(ms);
      },
      today: () => "2026-10-23",
    });

    expect(limiter.typingDelayMs()).toBe(2000);
    await limiter.waitTyping();
    expect(sleeps).toEqual([2000]);
  });

  it("menolak konfigurasi tidak masuk akal", () => {
    expect(() =>
      createRateLimiter({ minDelayMs: 2, maxDelayMs: 1, dailyCap: 1 }),
    ).toThrow();
    expect(() =>
      createRateLimiter({ minDelayMs: 1, maxDelayMs: 2, dailyCap: 0 }),
    ).toThrow();
  });
});
