import "server-only";

import { hashInviteToken } from "@/lib/crypto";
import { inviteStatus, type InviteStatus } from "@/lib/invite-status";
import { createAdminClient } from "@/lib/supabase/admin";

export type InvitePreview =
  | { status: "valid"; garageName: string }
  | { status: Exclude<InviteStatus, "valid"> | "notfound" | "unknown" };

// Pratinjau undangan untuk pemegang tautan. Nama garasi hanya dikembalikan
// selama undangan masih berlaku; tidak ada data anggota atau kendaraan.
// Penerimaan tetap diputuskan oleh accept_invite di database.
export async function getInvitePreview(token: string): Promise<InvitePreview> {
  const admin = createAdminClient();
  const { data: invite, error } = await admin
    .from("invites")
    .select("garage_id, created_by, used_at, revoked_at, expires_at")
    .eq("token_hash", hashInviteToken(token))
    .maybeSingle();

  if (error) {
    return { status: "unknown" };
  }
  if (!invite) {
    return { status: "notfound" };
  }

  const status = inviteStatus(invite, new Date());
  if (status !== "valid") {
    return { status };
  }
  if (!invite.created_by) {
    return { status: "revoked" };
  }

  const [garage, owner] = await Promise.all([
    admin.from("garages").select("name").eq("id", invite.garage_id).maybeSingle(),
    admin
      .from("garage_members")
      .select("user_id")
      .eq("garage_id", invite.garage_id)
      .eq("user_id", invite.created_by)
      .eq("role", "owner")
      .maybeSingle(),
  ]);

  if (garage.error || owner.error || !garage.data) {
    return { status: "unknown" };
  }
  // Pembuat bukan Owner lagi: accept_invite juga menolaknya.
  if (!owner.data) {
    return { status: "revoked" };
  }
  return { status: "valid", garageName: garage.data.name };
}
