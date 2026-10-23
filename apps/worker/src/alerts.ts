import type { OutgoingMessage, SendResult } from "@garage/shared";

import { logger } from "./logger";

export type AlertType = "disconnected" | "loggedOut" | "deadOutbox";

export interface AlertServiceDeps {
  send: (message: OutgoingMessage) => Promise<SendResult>;
  adminEmail: string;
  now?: () => number;
  /** Jendela anti-spam per jenis (default 1 jam). */
  windowMs?: number;
}

export interface AlertService {
  /** Kirim alert bila belum ada alert jenis ini dalam jendela waktu. */
  notify: (type: AlertType) => Promise<boolean>;
}

const DEFAULT_WINDOW_MS = 60 * 60 * 1000;

const SUBJECTS: Record<AlertType, string> = {
  disconnected: "[Garasi Keluarga] Koneksi WhatsApp terputus",
  loggedOut: "[Garasi Keluarga] Sesi WhatsApp keluar",
  deadOutbox: "[Garasi Keluarga] Pesan gagal total",
};

const BODIES: Record<AlertType, string> = {
  disconnected:
    "Koneksi WhatsApp worker terputus lebih dari 5 menit. Periksa koneksi internet dan status /health.",
  loggedOut:
    "Sesi WhatsApp bot tidak valid (loggedOut). Lakukan login ulang manual (lihat docs/setup-wa.md).",
  deadOutbox:
    "Ada pesan yang gagal dikirim total (dead). Periksa message_outbox atau /admin/status.",
};

// Alert admin (ARCHITECTURE.md bagian 13), maksimal satu email per jenis per jam.
export function createAlertService(deps: AlertServiceDeps): AlertService {
  const now = deps.now ?? (() => Date.now());
  const windowMs = deps.windowMs ?? DEFAULT_WINDOW_MS;
  const lastSent = new Map<AlertType, number>();

  return {
    async notify(type) {
      const current = now();
      const last = lastSent.get(type);
      if (last !== undefined && current - last < windowMs) {
        return false;
      }

      let ok = false;
      try {
        const result = await deps.send({
          to: deps.adminEmail,
          subject: SUBJECTS[type],
          text: BODIES[type],
        });
        ok = result.ok;
      } catch {
        // Tetap false; kegagalan dicatat di bawah.
      }

      if (!ok) {
        logger.warn({ type }, "alert: gagal mengirim email admin");
        return false;
      }

      lastSent.set(type, current);
      logger.info({ type }, "alert: email admin terkirim");
      return true;
    },
  };
}
