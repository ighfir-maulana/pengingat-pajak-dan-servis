import { buildReply, type Database, type OutgoingMessage, type SendResult } from "@garage/shared";
import { decrypt } from "@garage/shared/crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

import { logger } from "../logger";

export type VerifyOutcome = "ok" | "invalid" | "wrong_number";

export interface VerifyDeps {
  supabase: SupabaseClient<Database>;
  reply: (message: OutgoingMessage) => Promise<SendResult>;
  now?: () => Date;
}

// Langkah 9 ARCHITECTURE.md bagian 9.3. Pemeriksaan kode, kecocokan nomor,
// pemetaan LID, dan penandaan terverifikasi dilakukan dalam satu transaksi
// (consume_wa_verification) agar tidak ada celah balapan dengan penggantian
// nomor dari web.
export async function handleVerification(
  deps: VerifyDeps,
  input: {
    code: string;
    senderHash: string;
    senderPhone: string | null;
    /** JID @lid pengirim, untuk pemetaan wa_identities (T7.10). */
    lidJid?: string | null;
  },
): Promise<VerifyOutcome> {
  const { data, error } = await deps.supabase.rpc("consume_wa_verification", {
    p_code: input.code.toUpperCase(),
    p_sender_hash: input.senderHash,
    p_lid_jid: input.lidJid ?? null,
  });

  if (error) {
    if (error.message?.includes("wrong_number")) {
      return "wrong_number";
    }
    if (!error.message?.includes("invalid")) {
      logger.warn("inbound: verifikasi gagal");
    }
    return "invalid";
  }

  const row = Array.isArray(data) ? data[0] : null;
  if (!row) {
    return "invalid";
  }

  let replyPhone = input.senderPhone;
  if (!replyPhone && row.phone_enc) {
    try {
      replyPhone = decrypt(row.phone_enc, "profiles.nomor_wa");
    } catch {
      replyPhone = null;
    }
  }

  if (replyPhone) {
    await deps.reply({
      to: replyPhone,
      text: buildReply("verified"),
    });
  }

  return "ok";
}
