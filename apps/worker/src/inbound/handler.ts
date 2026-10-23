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

// JID @lid dipetakan ke nomor PN di wa/incoming.ts (remoteJidAlt). Bila masih
// @lid tanpa alternatif, hash tidak akan cocok dengan profil mana pun.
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

        if (!profile) {
          result = "ignored:unknown";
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
              senderPhone: sender.phone,
              parsed,
              quotedId: message.quotedId ?? null,
            });
          } catch {
            logger.error("inbound: gagal mengeksekusi perintah");
            result = "command:error";
          }
        }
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
