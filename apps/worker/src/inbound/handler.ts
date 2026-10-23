import type {
  Database,
  IncomingMessage,
  OutgoingMessage,
  SendResult,
} from "@garage/shared";
import { normalizePhone, parseCommand } from "@garage/shared";
import { blindIndex, decrypt, encrypt } from "@garage/shared/crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

import { logger } from "../logger";
import { executeCommand, type ParsedInboundCommand } from "./commands";
import { handleVerification } from "./verify";

export interface ExecuteInboundInput {
  profileId: string;
  senderPhone: string;
  parsed: ParsedInboundCommand;
  quotedId: string | null;
}

export interface InboundHandlerDeps {
  supabase: SupabaseClient<Database>;
  reply: (message: OutgoingMessage) => Promise<SendResult>;
  now?: () => Date;
  /** Dapat diganti di tes; default memakai executeCommand. */
  execute?: (input: ExecuteInboundInput) => Promise<string>;
}

export interface InboundHandler {
  handle: (message: IncomingMessage) => Promise<void>;
}

// JID @lid dipetakan ke nomor PN di wa/incoming.ts (remoteJidAlt). Bila hanya
// @lid yang tersedia, gunakan pemetaan wa_identities hasil verifikasi.
async function resolveSender(
  deps: InboundHandlerDeps,
  from: string,
): Promise<{ hash: string; phone: string | null }> {
  if (from.endsWith("@s.whatsapp.net")) {
    const at = from.indexOf("@");
    const userPart = at === -1 ? from : from.slice(0, at);
    const bare = userPart.split(":")[0] ?? userPart;
    const phone = normalizePhone(bare);
    return { hash: blindIndex(phone ?? bare, "wa"), phone };
  }

  if (from.endsWith("@lid")) {
    const { data } = await deps.supabase
      .from("wa_identities")
      .select("phone_hash")
      .eq("jid", from)
      .maybeSingle();
    return {
      hash: data?.phone_hash ?? blindIndex(from, "wa"),
      phone: null,
    };
  }

  const at = from.indexOf("@");
  const userPart = at === -1 ? from : from.slice(0, at);
  const bare = userPart.split(":")[0] ?? userPart;
  return { hash: blindIndex(bare, "wa"), phone: null };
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

      const sender = await resolveSender(deps, message.from);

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
          lidJid: message.lidJid ?? null,
        });
        result = `verif:${outcome}`;
      } else {
        const { data: profile } = await deps.supabase
          .from("profiles")
          .select("id, nomor_wa_enc")
          .eq("nomor_wa_hash", sender.hash)
          .maybeSingle();

        if (!profile) {
          result = "ignored:unknown";
        } else {
          let replyPhone = sender.phone;
          if (!replyPhone && profile.nomor_wa_enc) {
            try {
              replyPhone = decrypt(
                profile.nomor_wa_enc,
                "profiles.nomor_wa",
              );
            } catch {
              replyPhone = null;
            }
          }

          if (!replyPhone) {
            logger.warn("inbound: nomor balasan tidak tersedia");
            result = "command:error";
          } else {
            const execute =
              deps.execute ??
              ((input: ExecuteInboundInput) =>
                executeCommand(
                  {
                    supabase: deps.supabase,
                    reply: deps.reply,
                    now: deps.now,
                  },
                  input,
                ));

            try {
              result = await execute({
                profileId: profile.id,
                senderPhone: replyPhone,
                parsed,
                quotedId: message.quotedId ?? null,
              });
            } catch {
              logger.error("inbound: gagal mengeksekusi perintah");
              result = "command:error";
            }
          }
        }
      }

      await deps.supabase
        .from("inbound_messages")
        .update({ result })
        .eq("id", inserted.id);
    },
  };
}
