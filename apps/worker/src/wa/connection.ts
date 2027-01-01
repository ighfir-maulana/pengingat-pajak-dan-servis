import { normalizePhone, type Database, type IncomingMessage } from "@garage/shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  DisconnectReason,
  fetchLatestBaileysVersion,
  fetchLatestWaWebVersion,
  makeWASocket,
  type WAVersion,
  type WASocket,
} from "@whiskeysockets/baileys";
import qrcode from "qrcode-terminal";

import type { WaConnectionStatus } from "../health";
import { baileysLogger, logger } from "../logger";
import { useSupabaseAuthState } from "./auth-state";
import { reconnectDelayMs } from "./backoff";
import { toIncomingMessage } from "./incoming";
import { resolveWaVersion, VERSION_REJECTED_CODE } from "./version";

export interface WaConnectionManager {
  getStatus: () => WaConnectionStatus;
  getSocket: () => WASocket | undefined;
  stop: () => Promise<void>;
}

export interface WaConnectionOptions {
  supabase: SupabaseClient<Database>;
  /** Nomor bot untuk pairing code (opsional; alternatif QR). */
  pairingPhone?: string;
  /** Dipanggil saat sesi tidak bisa dipulihkan (401). */
  onLoggedOut?: () => void;
  /** Dipanggil bila koneksi tidak terbuka lebih lama dari downAlertMs. */
  onDownForLong?: () => void;
  /** Default 5 menit. */
  downAlertMs?: number;
  /** Pesan masuk yang sudah dipetakan ke bentuk domain (langkah 9.3). */
  onIncoming?: (message: IncomingMessage) => Promise<void>;
}

function disconnectCode(error: unknown): number | undefined {
  return (
    error as { output?: { statusCode?: number } } | undefined
  )?.output?.statusCode;
}

// Manajer koneksi WhatsApp (ARCHITECTURE.md bagian 11).
export async function startWhatsAppConnection(
  options: WaConnectionOptions,
): Promise<WaConnectionManager> {
  const { state, saveCreds, flush } = await useSupabaseAuthState(
    options.supabase,
    {
      onSaveFailed: (delayMs) => {
        logger.warn({ delayMs }, "wa: gagal menyimpan sesi; mencoba lagi");
      },
    },
  );

  let status: WaConnectionStatus = "connecting";
  let attempt = 0;
  let stopped = false;
  let socket: WASocket | undefined;
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
  let downTimer: ReturnType<typeof setTimeout> | undefined;
  let version: WAVersion | undefined;
  let versionStale = true;

  function isStopped(): boolean {
    return stopped;
  }

  function clearDownTimer(): void {
    if (downTimer) {
      clearTimeout(downTimer);
      downTimer = undefined;
    }
  }

  function startDownTimer(): void {
    if (stopped || downTimer) {
      return;
    }
    downTimer = setTimeout(() => {
      downTimer = undefined;
      if (status !== "open") {
        options.onDownForLong?.();
      }
    }, options.downAlertMs ?? 5 * 60 * 1000);
  }

  // Versi usang ditolak WhatsApp (405), jadi diambil ulang sampai berhasil.
  async function refreshVersion(): Promise<void> {
    const latest = await resolveWaVersion({
      sources: [
        {
          name: "web.whatsapp.com",
          fetch: () =>
            fetchLatestWaWebVersion({ signal: AbortSignal.timeout(10_000) }),
        },
        { name: "github", fetch: () => fetchLatestBaileysVersion() },
      ],
      onSourceFailed: (source) => {
        logger.warn({ source }, "wa: gagal mengambil versi web terbaru");
      },
    });
    if (!latest) {
      return;
    }
    version = latest;
    versionStale = false;
    logger.info({ version: latest.join(".") }, "wa: versi web dipakai");
  }

  function scheduleReconnect(): void {
    if (stopped || reconnectTimer) {
      return;
    }

    const delay = reconnectDelayMs(attempt);
    attempt += 1;
    status = "connecting";
    logger.info({ delayMs: delay, attempt }, "wa: menjadwalkan rekoneksi");

    reconnectTimer = setTimeout(() => {
      reconnectTimer = undefined;
      connect().catch(() => {
        logger.error("wa: gagal memulai koneksi");
        scheduleReconnect();
      });
    }, delay);
  }

  async function connect(): Promise<void> {
    if (stopped) {
      return;
    }
    status = "connecting";
    startDownTimer();

    if (versionStale) {
      await refreshVersion();
      // stop() bisa dipanggil selama menunggu versi.
      if (isStopped()) {
        return;
      }
    }

    const sock = makeWASocket({
      auth: state,
      logger: baileysLogger,
      syncFullHistory: false,
      ...(version ? { version } : {}),
    });
    socket = sock;

    sock.ev.on("creds.update", saveCreds);

    if (options.onIncoming) {
      const onIncoming = options.onIncoming;
      sock.ev.on("messages.upsert", (event) => {
        if (event.type !== "notify") {
          return;
        }
        for (const message of event.messages) {
          const incoming = toIncomingMessage(message);
          if (incoming) {
            // Bentuk JID saja, tanpa nomor lengkap (T7.10).
            logger.debug(
              {
                jidKind: incoming.lidJid ? "lid" : "pn",
                altAvailable:
                  incoming.lidJid !== undefined &&
                  !incoming.from.endsWith("@lid"),
              },
              "wa: pesan masuk",
            );
            void onIncoming(incoming).catch(() => {
              logger.error("wa: gagal memproses pesan masuk");
            });
          }
        }
      });
    }

    // Pairing code hanya diminta saat sesi belum terdaftar.
    if (options.pairingPhone && !state.creds.registered) {
      const phone = normalizePhone(options.pairingPhone);
      if (phone) {
        try {
          const code = await sock.requestPairingCode(phone);
          logger.info(
            { pairingCode: code },
            "wa: masukkan kode pairing di WhatsApp > Perangkat tertaut > Tautkan dengan nomor telepon",
          );
        } catch {
          logger.error("wa: gagal meminta kode pairing");
        }
      } else {
        logger.error("wa: WA_PAIRING_PHONE tidak valid");
      }
    }

    sock.ev.on("connection.update", (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        status = "connecting";
        qrcode.generate(qr, { small: true });
        logger.info("wa: pindai QR di atas (WhatsApp > Perangkat tertaut)");
      }

      if (connection === "open") {
        attempt = 0;
        status = "open";
        clearDownTimer();
        logger.info("wa: terhubung");
      }

      if (connection === "close") {
        const code = disconnectCode(lastDisconnect?.error);

        if (code === DisconnectReason.loggedOut) {
          status = "closed";
          stopped = true;
          clearDownTimer();
          if (reconnectTimer) {
            clearTimeout(reconnectTimer);
            reconnectTimer = undefined;
          }
          logger.error(
            "wa: sesi loggedOut; login ulang manual diperlukan (lihat docs/setup-wa.md)",
          );
          options.onLoggedOut?.();
          return;
        }

        if (code === VERSION_REJECTED_CODE) {
          versionStale = true;
        }

        status = "connecting";
        // Bukan `code`: nama itu disensor logger (kode verifikasi).
        logger.warn({ disconnectCode: code }, "wa: koneksi tertutup");
        startDownTimer();
        scheduleReconnect();
      }
    });
  }

  await connect();

  return {
    getStatus: () => status,
    getSocket: () => socket,
    async stop() {
      stopped = true;
      clearDownTimer();
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = undefined;
      }
      status = "closed";
      await socket?.end(undefined);
      await flush();
    },
  };
}
