import { describe, expect, it } from "vitest";

import { createReplyLimiter } from "./reply-limiter";

describe("createReplyLimiter", () => {
  it("membatasi 20 balasan per pengirim per jam", () => {
    let now = 0;
    const limiter = createReplyLimiter({
      now: () => now,
      sleep: async () => {},
    });

    for (let i = 0; i < 20; i += 1) {
      expect(limiter.canReply("a")).toBe(true);
      limiter.recordReply("a");
      now += 1000;
    }

    expect(limiter.canReply("a")).toBe(false);
    expect(limiter.remaining("a")).toBe(0);
    expect(limiter.canReply("b")).toBe(true);
  });

  it("mengizinkan lagi setelah jendela satu jam lewat", () => {
    let now = 0;
    const limiter = createReplyLimiter({
      now: () => now,
      sleep: async () => {},
    });

    for (let i = 0; i < 20; i += 1) {
      limiter.recordReply("a");
      now += 1000;
    }
    expect(limiter.canReply("a")).toBe(false);

    now += 60 * 60 * 1000;
    expect(limiter.canReply("a")).toBe(true);
  });

  it("memakai jeda acak 2-5 detik", async () => {
    const slept: number[] = [];
    const sleep = async (ms: number) => {
      slept.push(ms);
    };

    const min = createReplyLimiter({
      random: () => 0,
      sleep,
    });
    await min.waitDelay();
    expect(slept[0]).toBe(2000);

    const max = createReplyLimiter({
      random: () => 0.999999,
      sleep,
    });
    await max.waitDelay();
    expect(slept[1]).toBeGreaterThan(4999);
    expect(slept[1]).toBeLessThanOrEqual(5000);
  });

  it("menolak opsi tidak valid", () => {
    expect(
      () => createReplyLimiter({ minDelayMs: 6000, maxDelayMs: 2000 }),
    ).toThrow();
    expect(() => createReplyLimiter({ maxPerHour: 0 })).toThrow();
  });
});
