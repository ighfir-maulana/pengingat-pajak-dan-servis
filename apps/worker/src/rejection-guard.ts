import { basename } from "node:path";

export interface RejectionInfo {
  reason: string;
  /** Berkas dan baris asal galat, tanpa jalur lengkap. */
  at?: string;
}

const MAX_REASON = 200;

// Pesan galat pustaka bisa memuat nomor atau JID; keduanya tidak boleh masuk
// log (AGENTS.md aturan 7).
function redact(text: string): string {
  return text
    .replace(/[^\s@]+@[^\s@]+/g, "[alamat]")
    .replace(/\d{5,}/g, "[angka]")
    .slice(0, MAX_REASON);
}

export function describeRejection(reason: unknown): RejectionInfo {
  if (!(reason instanceof Error)) {
    return { reason: "bukan Error" };
  }
  const frame = /([^\s(]+:\d+):\d+\)?$/m.exec(reason.stack ?? "")?.[1];
  return {
    reason: redact(`${reason.name}: ${reason.message}`),
    ...(frame ? { at: basename(frame.replaceAll("\\", "/")) } : {}),
  };
}

type RejectionSource = {
  on: (
    event: "unhandledRejection",
    listener: (reason: unknown) => void,
  ) => unknown;
};

// Baileys punya handler async tanpa catch (mis. membalas server saat koneksi
// baru putus). Tanpa jaring ini Node menghentikan seluruh worker. Galat sinkron
// (uncaughtException) sengaja tetap menghentikan proses.
export function guardRejections(
  onRejection: (info: RejectionInfo) => void,
  source: RejectionSource = process,
): void {
  source.on("unhandledRejection", (reason) => {
    onRejection(describeRejection(reason));
  });
}
