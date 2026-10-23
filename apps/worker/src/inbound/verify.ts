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

// Langkah 9 ARCHITECTURE.md bagian 9.3.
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
  const now = deps.now?.() ?? new Date();

  const { data: verification, error } = await deps.supabase
    .from("wa_verifications")
    .select("id, user_id, expires_at")
    .eq("code", input.code.toUpperCase())
    .is("used_at", null)
    .maybeSingle();

  if (error || !verification) {
    return "invalid";
  }

  if (new Date(verification.expires_at) <= now) {
    return "invalid";
  }

  const { data: profile, error: profileError } = await deps.supabase
    .from("profiles")
    .select("nomor_wa_hash, nomor_wa_enc")
    .eq("id", verification.user_id)
    .maybeSingle();

  if (
    profileError ||
    !profile ||
    profile.nomor_wa_hash !== input.senderHash
  ) {
    return "wrong_number";
  }

  // Pemetaan LID -> hash nomor, dipakai untuk pesan @lid tanpa nomor PN.
  if (input.lidJid) {
    const { error: identityError } = await deps.supabase
      .from("wa_identities")
      .upsert(
        {
          jid: input.lidJid,
          phone_hash: input.senderHash,
          updated_at: now.toISOString(),
        },
        { onConflict: "jid" },
      );
    if (identityError) {
      logger.warn("inbound: gagal menyimpan pemetaan LID");
    }
  }

  const { error: updateError } = await deps.supabase
    .from("profiles")
    .update({ wa_verified_at: now.toISOString() })
    .eq("id", verification.user_id);

  if (updateError) {
    return "invalid";
  }

  await deps.supabase
    .from("wa_verifications")
    .update({ used_at: now.toISOString() })
    .eq("id", verification.id);

  let replyPhone = input.senderPhone;
  if (!replyPhone && profile.nomor_wa_enc) {
    try {
      replyPhone = decrypt(profile.nomor_wa_enc, "profiles.nomor_wa");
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
