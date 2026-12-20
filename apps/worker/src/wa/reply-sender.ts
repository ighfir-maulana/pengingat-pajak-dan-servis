import {
  normalizePhone,
  type OutgoingMessage,
  type SendResult,
} from "@garage/shared";

import type { WhatsAppSocket } from "./provider";
import type { ReplyLimiter } from "./reply-limiter";

export interface ReplySenderOptions {
  getSocket: () => WhatsAppSocket | undefined;
  isReady: () => boolean;
  limiter: ReplyLimiter;
}

// Pengirim balasan bot. Berbeda dari BaileysProvider: tidak memakai jeda
// global 30-60 detik maupun kuota harian, tetapi jeda 2-5 detik dan batas
// 20 balasan/pengirim/jam (ARCHITECTURE.md bagian 9.3 langkah 8).
export class ReplySender {
  private readonly options: ReplySenderOptions;

  constructor(options: ReplySenderOptions) {
    this.options = options;
  }

  async send(recipient: OutgoingMessage): Promise<SendResult> {
    const phone = normalizePhone(recipient.to);
    if (!phone) {
      return { ok: false, error: "Nomor WhatsApp tidak valid" };
    }

    const socket = this.options.getSocket();
    if (!socket || !this.options.isReady()) {
      return { ok: false, error: "WhatsApp belum terhubung" };
    }

    if (!this.options.limiter.canReply(phone)) {
      return { ok: false, error: "Batas balasan per jam tercapai" };
    }

    // Pesan bersamaan dari satu pengirim tidak boleh melewati batas:
    // slot dipesan sebelum await pertama.
    this.options.limiter.recordReply(phone);
    const jid = `${phone}@s.whatsapp.net`;

    try {
      await socket.sendPresenceUpdate("composing", jid);
      await this.options.limiter.waitDelay();
      const sent = await socket.sendMessage(jid, {
        text: recipient.text,
      });

      const messageId =
        (sent as { key?: { id?: string | null } | null } | undefined)?.key
          ?.id ?? undefined;

      return { ok: true, messageId };
    } catch {
      return { ok: false, error: "Gagal mengirim pesan WhatsApp" };
    }
  }
}
