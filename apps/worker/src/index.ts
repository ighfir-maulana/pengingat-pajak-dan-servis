import "./env";

import type { Database } from "@garage/shared";
import { createClient } from "@supabase/supabase-js";

import { createAlertService } from "./alerts";
import { config } from "./config";
import { EmailProvider } from "./email/provider";
import { guardConsole } from "./console-guard";
import { createHealthServer, type HealthSnapshot } from "./health";
import { createInboundHandler } from "./inbound/handler";
import { logger } from "./logger";
import { createOutboxConsumer } from "./outbox/consumer";
import { guardRejections } from "./rejection-guard";
import {
  startWhatsAppConnection,
  type WaConnectionManager,
} from "./wa/connection";
import { BaileysProvider } from "./wa/provider";
import { createRateLimiter } from "./wa/rate-limiter";
import { createReplyLimiter } from "./wa/reply-limiter";
import { ReplySender } from "./wa/reply-sender";
import { startWithRetry } from "./wa/start-with-retry";

guardConsole();
guardRejections((info) => {
  logger.error(info, "worker: galat tak tertangani; worker tetap berjalan");
});

const supabase = createClient<Database>(
  config.SUPABASE_URL,
  config.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } },
);

let connection: WaConnectionManager | undefined;
let stopping = false;

const limiter = createRateLimiter({
  minDelayMs: config.SEND_DELAY_MIN_SEC * 1000,
  maxDelayMs: config.SEND_DELAY_MAX_SEC * 1000,
  dailyCap: config.DAILY_SEND_CAP,
});

const whatsappProvider = new BaileysProvider({
  getSocket: () => connection?.getSocket(),
  isReady: () => connection?.getStatus() === "open",
  limiter,
});

const emailProvider = new EmailProvider({ smtp: config.smtp });

const replySender = new ReplySender({
  getSocket: () => connection?.getSocket(),
  isReady: () => connection?.getStatus() === "open",
  limiter: createReplyLimiter(),
});

const alerts = createAlertService({
  send: (message) => emailProvider.send(message),
  adminEmail: config.ADMIN_EMAIL,
});

const inboundHandler = createInboundHandler({
  supabase,
  reply: (message) => replySender.send(message),
});

const consumer = createOutboxConsumer({
  supabase,
  whatsapp: whatsappProvider,
  email: emailProvider,
  whatsappReady: () => connection?.getStatus() === "open",
  whatsappCanSend: () => limiter.canSend(),
  emailReady: () => emailProvider.isReady(),
  onDead: () => {
    void alerts.notify("deadOutbox");
  },
});

// /health publik: hasil kueri disimpan sebentar agar banjir permintaan tidak
// menjadi banjir kueri database.
const HEALTH_CACHE_MS = 15_000;
let pendingCache: { at: number; value: Promise<number> } | null = null;

function oldestPendingSec(): Promise<number> {
  const nowMs = Date.now();
  if (!pendingCache || nowMs - pendingCache.at > HEALTH_CACHE_MS) {
    pendingCache = { at: nowMs, value: queryOldestPendingSec() };
  }
  return pendingCache.value;
}

async function queryOldestPendingSec(): Promise<number> {
  const { data, error } = await supabase
    .from("message_outbox")
    .select("created_at")
    .in("status", ["pending", "sending"])
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error || !data) {
    return 0;
  }

  const age = Date.now() - new Date(data.created_at).getTime();
  return Math.max(0, Math.round(age / 1000));
}

async function currentHealth(): Promise<HealthSnapshot> {
  const last = limiter.lastSentAt();
  return {
    wa: connection?.getStatus() ?? "closed",
    oldestPendingSec: await oldestPendingSec(),
    lastSentAt: last === null ? null : new Date(last).toISOString(),
    sentToday: limiter.sentToday(),
  };
}

const server = createHealthServer(currentHealth);

server.listen(config.PORT, () => {
  logger.info({ port: config.PORT }, "worker: health server siap");
});

// Health server tetap hidup (503) sampai koneksi WA terbuka.
const starter = startWithRetry({
  start: () =>
    startWhatsAppConnection({
      supabase,
      pairingPhone: config.WA_PAIRING_PHONE,
      onLoggedOut: () => {
        void alerts.notify("loggedOut");
      },
      onDownForLong: () => {
        void alerts.notify("disconnected");
      },
      onIncoming: (message) => inboundHandler.handle(message),
    }),
  onStarted: (manager) => {
    connection = manager;
    if (stopping) {
      void manager.stop();
    }
  },
  onError: (error, delayMs) => {
    logger.error(
      { reason: error instanceof Error ? error.message : "unknown", delayMs },
      "worker: gagal memulai koneksi WhatsApp; mencoba lagi",
    );
  },
  onDownForLong: () => {
    void alerts.notify("disconnected");
  },
});

void consumer.start().catch(() => {
  logger.error("worker: gagal memulai konsumen outbox");
});

async function shutdown(signal: NodeJS.Signals): Promise<void> {
  logger.info({ signal }, "worker: berhenti");
  stopping = true;
  starter.stop();
  await consumer.stop();
  try {
    await connection?.stop();
  } catch {
    logger.error("worker: gagal menutup koneksi WhatsApp dengan rapi");
  }
  server.close(() => {
    process.exit(0);
  });
  // Jangan menggantung bila koneksi lambat ditutup.
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});
process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});
