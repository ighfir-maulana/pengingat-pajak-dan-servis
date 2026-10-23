const WINDOW_MS = 60 * 60 * 1000;

export interface ReplyLimiterOptions {
  /** Jeda minimum sebelum balasan dikirim (default 2 detik). */
  minDelayMs?: number;
  /** Jeda maksimum sebelum balasan dikirim (default 5 detik). */
  maxDelayMs?: number;
  /** Maksimal balasan per pengirim per jam (default 20). */
  maxPerHour?: number;
  now?: () => number;
  random?: () => number;
  sleep?: (ms: number) => Promise<void>;
}

export interface ReplyLimiter {
  canReply: (sender: string) => boolean;
  /** Jeda acak 2-5 detik; tidak memakai jeda global 30-60 detik. */
  waitDelay: () => Promise<void>;
  recordReply: (sender: string) => void;
  remaining: (sender: string) => number;
}

// Batas balasan bot (ARCHITECTURE.md bagian 9.3 langkah 8, X-11).
export function createReplyLimiter(
  options: ReplyLimiterOptions = {},
): ReplyLimiter {
  const minDelayMs = options.minDelayMs ?? 2000;
  const maxDelayMs = options.maxDelayMs ?? 5000;
  const maxPerHour = options.maxPerHour ?? 20;

  if (minDelayMs > maxDelayMs) {
    throw new Error("minDelayMs tidak boleh lebih besar dari maxDelayMs");
  }
  if (maxPerHour <= 0) {
    throw new Error("maxPerHour harus lebih dari 0");
  }

  const now = options.now ?? (() => Date.now());
  const random = options.random ?? Math.random;
  const sleep =
    options.sleep ??
    ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));

  const history = new Map<string, number[]>();

  function recent(sender: string): number[] {
    const cutoff = now() - WINDOW_MS;
    const list = (history.get(sender) ?? []).filter((at) => at > cutoff);
    history.set(sender, list);
    return list;
  }

  return {
    canReply(sender) {
      return recent(sender).length < maxPerHour;
    },
    async waitDelay() {
      const ms = minDelayMs + random() * (maxDelayMs - minDelayMs);
      await sleep(ms);
    },
    recordReply(sender) {
      recent(sender).push(now());
    },
    remaining(sender) {
      return Math.max(0, maxPerHour - recent(sender).length);
    },
  };
}
