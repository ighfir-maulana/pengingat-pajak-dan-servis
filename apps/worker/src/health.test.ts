import { get } from "node:http";
import type { AddressInfo } from "node:net";

import { afterEach, describe, expect, it } from "vitest";

import { createHealthServer, type WaConnectionStatus } from "./health";

let server: ReturnType<typeof createHealthServer> | undefined;

async function start(wa: WaConnectionStatus): Promise<string> {
  const created = createHealthServer(() => ({
    wa,
    oldestPendingSec: 0,
    lastSentAt: null,
    sentToday: 0,
  }));
  server = created;
  await new Promise<void>((resolve) => {
    created.listen(0, "127.0.0.1", resolve);
  });
  return `http://127.0.0.1:${(created.address() as AddressInfo).port}`;
}

// fetch menormalkan alamat, jadi jalur mentah dikirim lewat node:http.
function rawStatus(base: string, path: string): Promise<number | undefined> {
  return new Promise((resolve, reject) => {
    get({ port: new URL(base).port, host: "127.0.0.1", path }, (response) => {
      response.resume();
      resolve(response.statusCode);
    }).on("error", reject);
  });
}

afterEach(() => {
  server?.close();
  server = undefined;
});

describe("createHealthServer", () => {
  it.each(["open", "connecting", "closed"] as const)(
    "/live selalu 200 saat WA %s",
    async (wa) => {
      const response = await fetch(`${await start(wa)}/live`);
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ ok: true });
    },
  );

  it("/health 200 hanya saat WA terbuka", async () => {
    expect((await fetch(`${await start("open")}/health`)).status).toBe(200);
    server?.close();
    expect((await fetch(`${await start("closed")}/health`)).status).toBe(503);
  });

  it.each(["//", "///", "//:80", "//live", "/%"])(
    "menjawab 404 untuk alamat aneh %s",
    async (path) => {
      expect(await rawStatus(await start("open"), path)).toBe(404);
    },
  );

  it("mengabaikan query pada /live", async () => {
    expect(await rawStatus(await start("open"), "/live?x=1")).toBe(200);
  });
});
