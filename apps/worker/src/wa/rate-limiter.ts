import { todayJakarta } from "@garage/shared";

const TYPING_MIN_MS = 1000;
const TYPING_MAX_MS = 3000;

export interface RateLimiterOptions {
  minDelayMs: number;
  maxDelayMs: number;
  dailyCap: number;
  /** Jam yang dapat diganti di tes. */
  now?: () => number;
  random?: () => number;
  sleep?: (ms: number) => Promise<void>;
  /** Tanggal Asia/Jakarta untuk reset kuota harian. */
  today?: () => string;
}

export interface RateLimiter {
  canSend: () => boolean;
  /** Tunggu jeda acak sejak pengiriman terakhir (pesan pertama langsung). */
  waitForSlot: () => Promise<void>;
  typingDelayMs: () => number;
  waitTyping: () => Promise<void>;
  recordSent: () => void;
  sentToday: () => number;
  lastSentAt: () => number | null;
}

// Pembatas laju WhatsApp (ARCHITECTURE.md bagian 11).
export function createRateLimiter(options: RateLimiterOptions): RateLimiter {
  if (options.minDelayMs > options.maxDelayMs) {
    throw new Error("minDelayMs tidak boleh lebih besar dari maxDelayMs");
  }
  if (options.dailyCap <= 0) {
    throw new Error("dailyCap harus lebih dari 0");
  }

  const now = options.now ?? (() => Date.now());
  const random = options.random ?? Math.random;
  const sleep =
    options.sleep ??
    ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const today = options.today ?? todayJakarta;

  let day = today();
  let sent = 0;
  let last: number | null = null;

  function rollDay(): void {
    const current = today();
    if (current !== day) {
      day = current;
      sent = 0;
    }
  }

  function slotDelayMs(): number {
    return (
      options.minDelayMs +
      random() * (options.maxDelayMs - options.minDelayMs)
    );
  }

  function typingDelay(): number {
    return TYPING_MIN_MS + random() * (TYPING_MAX_MS - TYPING_MIN_MS);
  }

  return {
    canSend() {
      rollDay();
      return sent < options.dailyCap;
    },
    async waitForSlot() {
      if (last === null) {
        return;
      }
      const wait = last + slotDelayMs() - now();
      if (wait > 0) {
        await sleep(wait);
      }
    },
    typingDelayMs: typingDelay,
    async waitTyping() {
      await sleep(typingDelay());
    },
    recordSent() {
      rollDay();
      sent += 1;
      last = now();
    },
    sentToday() {
      rollDay();
      return sent;
    },
    lastSentAt() {
      return last;
    },
  };
}
