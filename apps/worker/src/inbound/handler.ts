import type {
  Database,
  IncomingMessage,
  OutgoingMessage,
  SendResult,
} from "@garage/shared";
import { normalizePhone, parseCommand } from "@garage/shared";
import { blindIndex, encrypt } from "@garage/shared/crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

import { logger } from "../logger";
import { handleVerification } from "./verify";

export interface InboundHandlerDeps {
  supabase: SupabaseClient<Database>;
  reply: (message: OutgoingMessage) => Promise<SendResult>;
  now?: () => Date;
}

export interface InboundHandler {
  handle: (message: IncomingMessage) => Promise<void>;
}

// @lid belum dipetakan pada T7.8 (spike T7.10); hash LID tidak akan cocok
// dengan profil mana pun sehingga pesan diperlakukan sebagai pengirim asing.
function resolveSender(from: string): {
  hash: string;
  phone: string | null;
} {
  const at = from.indexOf("@");
  const userPart = at === -1 ? from : from.slice(0, at);
  const bare = userPart.split(":")[0] ?? userPart;
  const phone = from.endsWith("@s.whatsapp.net")
    ? normalizePhone(bare)
    : null;

  return { hash: blindIndex(phone ?? bare, "wa"), phone };
}

// Langkah 1-5 ARCHITECTURE.md bagian 9.3 (verifikasi di langkah 9).
export function createInboundHandler(
  deps: InboundHandlerDeps,
): InboundHandler {
  return {
    async handle(message) {
      // Langkah 1: pesan grup diabaikan.
      if (message.isGroup) {
        return;
      }

      const sender = resolveSender(message.from);

      // Langkah 2: simpan lebih dulu; wa_message_id unik mencegah pemrosesan ganda.
      const { data: inserted, error } = await deps.supabase
        .from("inbound_messages")
        .insert({
          wa_message_id: message.id,
          sender_hash: sender.hash,
          text_enc: encrypt(message.text, "inbound_messages.text"),
          quoted_wa_message_id: message.quotedId ?? null,
        })
        .select("id")
        .single();

      if (error || !inserted) {
        if (error?.code === "23505") {
          return;
        }
        logger.error("inbound: gagal menyimpan pesan");
        return;
      }

      const parsed = parseCommand(message.text);
      let result: string;

      if (parsed.kind === "verif") {
        // Langkah 5 + 9: pengirim asing tetap diproses untuk VERIF.
        const outcome = await handleVerification(deps, {
          code: parsed.code,
          senderHash: sender.hash,
          senderPhone: sender.phone,
        });
        result = `verif:${outcome}`;
      } else if (sender.phone) {
        const { data: profile } = await deps.supabase
          .from("profiles")
          .select("id")
          .eq("nomor_wa_hash", sender.hash)
          .maybeSingle();

        // Langkah 6-8 (eksekusi perintah) diimplementasikan pada T7.9.
        result = profile ? "command:deferred" : "ignored:unknown";
      } else {
        result = "ignored:unknown";
      }

      await deps.supabase
        .from("inbound_messages")
        .update({ result })
        .eq("id", inserted.id);
    },
  };
}
