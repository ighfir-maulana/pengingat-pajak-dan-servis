import { EventEmitter } from "node:events";

import type { Database } from "@garage/shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { startWhatsAppConnection } from "./connection";

const makeWASocket = vi.hoisted(() => vi.fn());

vi.mock("@whiskeysockets/baileys", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@whiskeysockets/baileys")>()),
  fetchLatestWaWebVersion: () => Promise.resolve({ version: [2, 3000, 9] }),
  makeWASocket,
}));

const supabase = {
  from: () => ({
    select: () => ({
      eq: () => ({
        maybeSingle: () => Promise.resolve({ data: null, error: null }),
      }),
    }),
  }),
} as unknown as SupabaseClient<Database>;

function createSocket() {
  return { ev: new EventEmitter(), end: () => Promise.resolve() };
}

describe("startWhatsAppConnection", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    makeWASocket.mockReset();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("tetap menyambung ulang bila membuka koneksi melempar galat", async () => {
    const first = createSocket();
    const last = createSocket();
    makeWASocket
      .mockReturnValueOnce(first)
      .mockImplementationOnce(() => {
        throw new Error("gagal");
      })
      .mockReturnValueOnce(last);
    const manager = await startWhatsAppConnection({ supabase });

    first.ev.emit("connection.update", { connection: "close" });
    await vi.advanceTimersByTimeAsync(1000 + 2000);
    expect(makeWASocket).toHaveBeenCalledTimes(3);

    last.ev.emit("connection.update", { connection: "open" });
    expect(manager.getStatus()).toBe("open");
    await manager.stop();
  });
});
