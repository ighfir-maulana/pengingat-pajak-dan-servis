export type InviteStatus = "valid" | "used" | "revoked" | "expired";

export interface InviteStatusRow {
  used_at: string | null;
  revoked_at: string | null;
  expires_at: string;
}

// Urutannya sama dengan fungsi database accept_invite.
export function inviteStatus(row: InviteStatusRow, now: Date): InviteStatus {
  if (row.used_at) {
    return "used";
  }
  if (row.revoked_at) {
    return "revoked";
  }
  if (new Date(row.expires_at).getTime() <= now.getTime()) {
    return "expired";
  }
  return "valid";
}
