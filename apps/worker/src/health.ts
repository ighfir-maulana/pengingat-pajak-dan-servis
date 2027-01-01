import {
  createServer,
  type Server,
  type ServerResponse,
} from "node:http";

export type WaConnectionStatus = "open" | "connecting" | "closed";

export interface HealthSnapshot {
  wa: WaConnectionStatus;
  oldestPendingSec: number;
  lastSentAt: string | null;
  sentToday: number;
}

export type HealthSnapshotProvider = () =>
  | HealthSnapshot
  | Promise<HealthSnapshot>;

function sendJson(
  response: ServerResponse,
  status: number,
  body: unknown,
): void {
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  response.end(JSON.stringify(body));
}

// GET /health (ARCHITECTURE.md bagian 13): 200 hanya bila WA terbuka.
export function createHealthServer(
  getSnapshot: HealthSnapshotProvider,
): Server {
  return createServer(async (request, response) => {
    if (request.method !== "GET") {
      sendJson(response, 405, { error: "Method not allowed" });
      return;
    }

    // Bukan `new URL()`: alamat seperti `//` membuatnya melempar galat, dan
    // alamat ini terbuka untuk umum.
    const pathname = (request.url ?? "/").split("?", 1)[0];
    // Untuk ping penjaga: selalu 200 selama proses hidup. /health yang 503
    // berjam-jam membuat cron-job.org mematikan ping, lalu worker tertidur.
    if (pathname === "/live") {
      sendJson(response, 200, { ok: true });
      return;
    }
    if (pathname !== "/health") {
      sendJson(response, 404, { error: "Not found" });
      return;
    }

    let snapshot: HealthSnapshot;
    try {
      snapshot = await getSnapshot();
    } catch {
      // Jangan bocorkan detail galat ke pemanggil.
      sendJson(response, 503, {
        wa: "closed",
        oldestPendingSec: 0,
        lastSentAt: null,
        sentToday: 0,
      });
      return;
    }

    sendJson(response, snapshot.wa === "open" ? 200 : 503, snapshot);
  });
}
