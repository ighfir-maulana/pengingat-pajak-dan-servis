import "./env";

import type { Database } from "@garage/shared";
import { createClient } from "@supabase/supabase-js";

import { config } from "./config";
import { createHealthServer, type HealthSnapshot } from "./health";
import { logger } from "./logger";
import {
  startWhatsAppConnection,
  type WaConnectionManager,
} from "./wa/connection";

const supabase = createClient<Database>(
  config.SUPABASE_URL,
  config.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } },
);

// T7.6 akan mengisi oldestPendingSec/lastSentAt/sentToday dari outbox.
let connection: WaConnectionManager | undefined;

function currentHealth(): HealthSnapshot {
  return {
    wa: connection?.getStatus() ?? "closed",
    oldestPendingSec: 0,
    lastSentAt: null,
    sentToday: 0,
  };
}

const server = createHealthServer(currentHealth);

server.listen(config.PORT, () => {
  logger.info({ port: config.PORT }, "worker: health server siap");
});

// Health server tetap hidup (503) sampai koneksi WA terbuka.
startWhatsAppConnection({
  supabase,
  pairingPhone: config.WA_PAIRING_PHONE,
  onLoggedOut: () => {
    // Alert email ditambahkan pada T7.7.
    logger.error("worker: perlu login ulang WhatsApp (lihat docs/setup-wa.md)");
  },
})
  .then((manager) => {
    connection = manager;
  })
  .catch(() => {
    logger.error("worker: gagal memulai koneksi WhatsApp");
  });

async function shutdown(signal: NodeJS.Signals): Promise<void> {
  logger.info({ signal }, "worker: berhenti");
  await connection?.stop();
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
