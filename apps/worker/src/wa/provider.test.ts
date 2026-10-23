import { describe, expect, it } from "vitest";

import { BaileysProvider, type WhatsAppSocket } from "./provider";
import { createRateLimiter } from "./rate-limiter";

function setup(
  options: { dailyCap?: number; isReady?: () => boolean } = {},
) {
  const presence: string[] = [];
  const messages: Array<{ jid: string; text: string }> = [];
  const socket: WhatsAppSocket = {
    sendPresenceUpdate: async (_type, jid) => {
      presence.push(jid);
    },
    sendMessage: async (jid, content) => {
      messages.push({ jid, text: content.text });
      return { key: { id: "msg-1" } };
    },
  };

  let time = 0;
  const sleeps: number[] = [];
  const limiter = createRateLimiter({
    minDelayMs: 30_000,
    maxDelayMs: 60_000,
    dailyCap: options.dailyCap ?? 2,
    now: () => time,
    random: () => 0.5,
    sleep: async (ms) => {
      sleeps.push(ms);
      time += ms;
    },
    today: () => "2026-10-23",
  });

  const provider = new BaileysProvider({
    getSocket: () => socket,
    isReady: options.isReady ?? (() => true),
    limiter,
  });

  return { provider, presence, messages, sleeps, limiter };
}

describe("BaileysProvider", () => {
  it("mengirim ke JID, menampilkan mengetik, dan mencatat kuota", async () => {
    const { provider, presence, messages, sleeps, limiter } = setup();

    const result = await provider.send({
      to: "0812-3456-7890",
      text: "halo",
    });

    expect(result).toEqual({ ok: true, messageId: "msg-1" });
    expect(presence).toEqual(["6281234567890@s.whatsapp.net"]);
    expect(messages).toEqual([
      { jid: "6281234567890@s.whatsapp.net", text: "halo" },
    ]);
    expect(sleeps).toEqual([2000]);
    expect(limiter.sentToday()).toBe(1);
  });

  it("menunggu jeda antar pesan", async () => {
    const { provider, sleeps } = setup();

    await provider.send({ to: "081234567890", text: "satu" });
    await provider.send({ to: "081234567890", text: "dua" });

    expect(sleeps).toEqual([2000, 45000, 2000]);
  });

  it("menolak saat kuota habis", async () => {
    const { provider, messages } = setup({ dailyCap: 1 });

    await provider.send({ to: "081234567890", text: "satu" });
    const result = await provider.send({
      to: "081234567890",
      text: "dua",
    });

    expect(result).toEqual({ ok: false, error: "Kuota harian habis" });
    expect(messages).toHaveLength(1);
  });

  it("menolak nomor tidak valid", async () => {
    const { provider, presence, messages } = setup();

    const result = await provider.send({ to: "bukan-nomor", text: "x" });

    expect(result).toEqual({
      ok: false,
      error: "Nomor WhatsApp tidak valid",
    });
    expect(presence).toHaveLength(0);
    expect(messages).toHaveLength(0);
  });

  it("menolak saat WhatsApp belum terhubung", async () => {
    const { provider, messages } = setup({ isReady: () => false });

    const result = await provider.send({ to: "081234567890", text: "x" });

    expect(result).toEqual({
      ok: false,
      error: "WhatsApp belum terhubung",
    });
    expect(messages).toHaveLength(0);
    expect(provider.isReady()).toBe(false);
  });
});
