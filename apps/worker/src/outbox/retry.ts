export type FailureStatus = "pending" | "failed" | "dead";

export interface RetryDecision {
  status: FailureStatus;
  delayMs: number | null;
}

// Jeda retry sesuai ARCHITECTURE.md bagian 9.2 (percobaan ke-1, 2, 3).
export const DEFAULT_RETRY_DELAYS_MS = [
  5 * 60_000,
  15 * 60_000,
  60 * 60_000,
] as const;

export const DEFAULT_MAX_ATTEMPTS = 3;

// Percobaan ke-3 yang gagal langsung menjadi failed (WhatsApp) atau dead
// (email) dan memicu email fallback untuk WhatsApp.
export function decideFailure(
  attempt: number,
  channel: "whatsapp" | "email",
  options: {
    maxAttempts?: number;
    retryDelaysMs?: readonly number[];
  } = {},
): RetryDecision {
  const maxAttempts = options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
  if (attempt >= maxAttempts) {
    return {
      status: channel === "whatsapp" ? "failed" : "dead",
      delayMs: null,
    };
  }

  const delays = options.retryDelaysMs ?? DEFAULT_RETRY_DELAYS_MS;
  const index = Math.min(Math.max(attempt - 1, 0), delays.length - 1);
  return { status: "pending", delayMs: delays[index] ?? 0 };
}
