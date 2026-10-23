import {
  normalizePhone,
  type NotificationProvider,
  type OutgoingMessage,
  type SendResult,
} from "@garage/shared";

import type { RateLimiter } from "./rate-limiter";

// Port sempit ke WASocket agar provider mudah diuji dan tidak membocorkan Baileys.
export interface WhatsAppSocket {
  sendPresenceUpdate: (type: "composing", jid: string) => Promise<void>;
  sendMessage: (jid: string, content: { text: string }) => Promise<unknown>;
}

export interface BaileysProviderOptions {
  getSocket: () => WhatsAppSocket | undefined;
  isReady: () => boolean;
  limiter: RateLimiter;
}

export class BaileysProvider implements NotificationProvider {
  readonly channel = "whatsapp" as const;
  private readonly options: BaileysProviderOptions;

  constructor(options: BaileysProviderOptions) {
    this.options = options;
  }

  isReady(): boolean {
    return this.options.isReady();
  }

  async send(msg: OutgoingMessage): Promise<SendResult> {
    const phone = normalizePhone(msg.to);
    if (!phone) {
      return { ok: false, error: "Nomor WhatsApp tidak valid" };
    }

    const socket = this.options.getSocket();
    if (!socket || !this.options.isReady()) {
      return { ok: false, error: "WhatsApp belum terhubung" };
    }

    if (!this.options.limiter.canSend()) {
      return { ok: false, error: "Kuota harian habis" };
    }

    const jid = `${phone}@s.whatsapp.net`;

    try {
      await this.options.limiter.waitForSlot();
      await socket.sendPresenceUpdate("composing", jid);
      await this.options.limiter.waitTyping();
      const sent = await socket.sendMessage(jid, { text: msg.text });
      const messageId =
        (sent as { key?: { id?: string | null } | null } | undefined)?.key
          ?.id ?? undefined;

      this.options.limiter.recordSent();
      return { ok: true, messageId };
    } catch {
      return { ok: false, error: "Gagal mengirim pesan WhatsApp" };
    }
  }
}
