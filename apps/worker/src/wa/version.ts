import type { WAVersion } from "@whiskeysockets/baileys";

/** Kode putus saat WhatsApp menolak versi klien yang sudah usang. */
export const VERSION_REJECTED_CODE = 405;

export interface WaVersionSource {
  name: string;
  fetch: () => Promise<{ version: WAVersion; error?: unknown }>;
}

export interface WaVersionResolverOptions {
  sources: WaVersionSource[];
  /** Dipanggil untuk tiap sumber yang gagal. */
  onSourceFailed?: (name: string) => void;
  /** Batas tunggu per sumber (default 10 detik). */
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 10_000;

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error("timeout"));
    }, timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => {
    clearTimeout(timer);
  });
}

// Coba tiap sumber berurutan. Baileys mengembalikan versi bawaan yang usang
// beserta `error` saat gagal, jadi hasil seperti itu dianggap gagal.
export async function resolveWaVersion(
  options: WaVersionResolverOptions,
): Promise<WAVersion | undefined> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  for (const source of options.sources) {
    try {
      const result = await withTimeout(source.fetch(), timeoutMs);
      if (!result.error) {
        return result.version;
      }
    } catch {
      // Lanjut ke sumber berikutnya; kegagalan dilaporkan di bawah.
    }
    options.onSourceFailed?.(source.name);
  }

  return undefined;
}
