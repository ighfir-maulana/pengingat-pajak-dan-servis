import { reconnectDelayMs } from "./backoff";

export interface StartWithRetryOptions<T> {
  start: () => Promise<T>;
  onStarted: (value: T) => void;
  /** Dipanggil tiap kegagalan, sebelum menunggu percobaan berikutnya. */
  onError: (error: unknown, delayMs: number) => void;
  /** Dipanggil sekali bila belum berhasil setelah downAlertMs. */
  onDownForLong?: () => void;
  /** Default 5 menit. */
  downAlertMs?: number;
}

// Kegagalan saat start (mis. database sesaat tidak terjangkau) dicoba lagi
// dengan backoff. Tanpa ini worker tetap hidup tetapi tidak pernah terhubung.
export function startWithRetry<T>(
  options: StartWithRetryOptions<T>,
): { stop: () => void } {
  let stopped = false;
  let attempt = 0;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;

  const downTimer = setTimeout(() => {
    options.onDownForLong?.();
  }, options.downAlertMs ?? 5 * 60 * 1000);

  function stop(): void {
    stopped = true;
    clearTimeout(downTimer);
    clearTimeout(retryTimer);
  }

  async function run(): Promise<void> {
    let value: T;
    try {
      value = await options.start();
    } catch (error) {
      if (stopped) {
        return;
      }
      const delayMs = reconnectDelayMs(attempt);
      attempt += 1;
      options.onError(error, delayMs);
      retryTimer = setTimeout(() => void run(), delayMs);
      return;
    }
    clearTimeout(downTimer);
    // Tetap diserahkan walau sudah dihentikan, agar pemanggil bisa menutupnya.
    options.onStarted(value);
  }

  void run();
  return { stop };
}
