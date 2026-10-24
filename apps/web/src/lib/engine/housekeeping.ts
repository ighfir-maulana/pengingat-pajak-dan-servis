import "server-only";

import { deleteUnverifiedUsers } from "@/lib/engine/delete-unverified";
import { createAdminClient } from "@/lib/supabase/admin";

const DAY_MS = 24 * 60 * 60 * 1000;
const RETENTION_DAYS = 30;
const CODE_GRACE_DAYS = 1;

export interface HousekeepingResult {
  outboxDeleted: number;
  inboundDeleted: number;
  verificationsDeleted: number;
  unverifiedDeleted: number;
}

// Langkah 8 ARCHITECTURE.md bagian 9.1.
export async function runHousekeeping(
  options: { now?: Date } = {},
): Promise<HousekeepingResult> {
  const admin = createAdminClient();
  const now = options.now ?? new Date();
  const retentionCutoff = new Date(
    now.getTime() - RETENTION_DAYS * DAY_MS,
  ).toISOString();
  const codeCutoff = new Date(
    now.getTime() - CODE_GRACE_DAYS * DAY_MS,
  ).toISOString();

  const { data: outbox, error: outboxError } = await admin
    .from("message_outbox")
    .delete()
    .in("status", ["sent", "dead"])
    .lt("created_at", retentionCutoff)
    .select("id");
  if (outboxError) {
    throw outboxError;
  }

  const { data: inbound, error: inboundError } = await admin
    .from("inbound_messages")
    .delete()
    .lt("received_at", retentionCutoff)
    .select("id");
  if (inboundError) {
    throw inboundError;
  }

  const { data: verifications, error: verificationError } = await admin
    .from("wa_verifications")
    .delete()
    .lt("expires_at", codeCutoff)
    .select("id");
  if (verificationError) {
    throw verificationError;
  }

  // Akun belum terverifikasi > 24 jam tidak boleh menghabiskan slot kuota.
  const unverifiedDeleted = await deleteUnverifiedUsers(admin, now);

  return {
    outboxDeleted: outbox?.length ?? 0,
    inboundDeleted: inbound?.length ?? 0,
    verificationsDeleted: verifications?.length ?? 0,
    unverifiedDeleted,
  };
}
