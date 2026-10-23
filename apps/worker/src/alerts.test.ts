import type { OutgoingMessage } from "@garage/shared";
import { describe, expect, it } from "vitest";

import { createAlertService } from "./alerts";

describe("createAlertService", () => {
  it("mengirim email admin dan membatasi satu per jenis per jam", async () => {
    let time = 0;
    const sent: OutgoingMessage[] = [];
    const service = createAlertService({
      send: async (message) => {
        sent.push(message);
        return { ok: true };
      },
      adminEmail: "admin@test.dev",
      now: () => time,
      windowMs: 3_600_000,
    });

    expect(await service.notify("loggedOut")).toBe(true);
    expect(sent).toHaveLength(1);
    expect(sent[0]?.to).toBe("admin@test.dev");
    expect(sent[0]?.subject).toContain("Sesi WhatsApp");

    expect(await service.notify("loggedOut")).toBe(false);
    expect(sent).toHaveLength(1);

    time += 3_600_000;
    expect(await service.notify("loggedOut")).toBe(true);
    expect(sent).toHaveLength(2);
  });

  it("jenis berbeda tidak saling membatasi", async () => {
    const sent: OutgoingMessage[] = [];
    const service = createAlertService({
      send: async (message) => {
        sent.push(message);
        return { ok: true };
      },
      adminEmail: "admin@test.dev",
      now: () => 0,
    });

    expect(await service.notify("deadOutbox")).toBe(true);
    expect(await service.notify("disconnected")).toBe(true);
    expect(sent).toHaveLength(2);
  });

  it("gagal kirim tidak mencatat waktu sehingga bisa dicoba lagi", async () => {
    let sendOk = false;
    const sent: OutgoingMessage[] = [];
    const service = createAlertService({
      send: async (message) => {
        sent.push(message);
        return sendOk ? { ok: true } : { ok: false, error: "gagal" };
      },
      adminEmail: "admin@test.dev",
      now: () => 0,
    });

    expect(await service.notify("disconnected")).toBe(false);
    expect(sent).toHaveLength(1);

    sendOk = true;
    expect(await service.notify("disconnected")).toBe(true);
    expect(sent).toHaveLength(2);
  });

  it("tidak melempar bila pengirim error", async () => {
    const service = createAlertService({
      send: async () => {
        throw new Error("smtp mati");
      },
      adminEmail: "admin@test.dev",
      now: () => 0,
    });

    expect(await service.notify("deadOutbox")).toBe(false);
  });
});
