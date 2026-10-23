import type {
  Database,
  OutgoingMessage,
  SendResult,
} from "@garage/shared";
import { buildReply } from "@garage/shared";
import type { SupabaseClient } from "@supabase/supabase-js";

export type VerifyOutcome = "ok" | "invalid" | "wrong_number";

export interface VerifyDeps {
  supabase: SupabaseClient<Database>;
  reply: (message: OutgoingMessage) => Promise<SendResult>;
  now?: () => Date;
}

// Langkah 9 ARCHITECTURE.md bagian 9.3.
export async function handleVerification(
  deps: VerifyDeps,
  input: { code: string; senderHash: string; senderPhone: string | null },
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
    .select("nomor_wa_hash")
    .eq("id", verification.user_id)
    .maybeSingle();

  if (
    profileError ||
    !profile ||
    profile.nomor_wa_hash !== input.senderHash
  ) {
    return "wrong_number";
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

  if (input.senderPhone) {
    await deps.reply({
      to: input.senderPhone,
      text: buildReply("verified"),
    });
  }

  return "ok";
}
