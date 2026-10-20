"use server";

import { createInviteToken, hashInviteToken } from "@/lib/crypto";
import { createClient } from "@/lib/supabase/server";

const INVITE_TTL_MS = 48 * 60 * 60 * 1000;

export type CreateInviteResult =
  | { ok: true; id: string; token: string; expiresAt: string }
  | { ok: false; error: string };

export type InviteActionResult = { ok: true } | { ok: false; error: string };

// Token mentah hanya dikembalikan sekali ke pemanggil; database menyimpan
// hash SHA-256-nya saja (TASKS.md T4.3).
export async function createInvite(input: {
  garageId: string;
}): Promise<CreateInviteResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };
  }

  const token = createInviteToken();
  const expiresAt = new Date(Date.now() + INVITE_TTL_MS).toISOString();

  // RLS invites_*_owner menolak bila pemanggil bukan Owner garasi.
  const { data, error } = await supabase
    .from("invites")
    .insert({
      garage_id: input.garageId,
      token_hash: hashInviteToken(token),
      created_by: user.id,
      expires_at: expiresAt,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: "Gagal membuat undangan. Pastikan kamu Owner garasi ini.",
    };
  }

  return { ok: true, id: data.id, token, expiresAt };
}

export async function revokeInvite(input: {
  inviteId: string;
}): Promise<InviteActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };
  }

  const { error } = await supabase
    .from("invites")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", input.inviteId)
    .is("used_at", null)
    .is("revoked_at", null);

  if (error) {
    return { ok: false, error: "Gagal mencabut undangan. Coba lagi." };
  }

  return { ok: true };
}
