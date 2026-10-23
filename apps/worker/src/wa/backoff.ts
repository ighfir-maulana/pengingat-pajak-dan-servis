const BASE_MS = 1000;
const MAX_MS = 5 * 60 * 1000;

// Backoff eksponensial: 1 dtk, 2 dtk, 4 dtk, ... dibatasi 5 menit.
export function reconnectDelayMs(attempt: number): number {
  const exponent = Math.max(0, Math.trunc(attempt));
  return Math.min(BASE_MS * 2 ** exponent, MAX_MS);
}
