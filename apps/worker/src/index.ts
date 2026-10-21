import "./env";

import { config } from "./config";
import { createHealthServer, type HealthSnapshot } from "./health";
import { logger } from "./logger";

// T7.3 akan mengisi status ini dari manajer koneksi WhatsApp.
function currentHealth(): HealthSnapshot {
  return {
    wa: "closed",
    oldestPendingSec: 0,
    lastSentAt: null,
    sentToday: 0,
  };
}

const server = createHealthServer(currentHealth);

server.listen(config.PORT, () => {
  logger.info({ port: config.PORT }, "worker: health server siap");
});

function shutdown(signal: NodeJS.Signals): void {
  logger.info({ signal }, "worker: berhenti");
  server.close(() => {
    process.exit(0);
  });
  // Jangan menggantung bila koneksi lambat ditutup.
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
