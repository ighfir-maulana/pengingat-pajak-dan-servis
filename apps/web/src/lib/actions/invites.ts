"use server";

import { redirect } from "next/navigation";

import { createInviteToken, hashInviteToken } from "@/lib/crypto";
import { consumeRateLimit } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const INVITE_TTL_MS = 48 * 60 * 60 * 1000;

function inviteErrorCode(message?: string): string {
  if (!message) {
    return "unknown";
  }
  if (message.includes("tidak ditemukan")) {
    return "notfound";
  }
  if (message.includes("sudah dipakai")) {
    return "used";
  }
  if (message.includes("dicabut")) {
    return "revoked";
  }
  if (message.includes("kedaluwarsa")) {
    return "expired";
  }
  return "unknown";
}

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

  const admin = createAdminClient();
  const allowed = await consumeRateLimit(admin, "invite", user.id);
  if (!allowed) {
    return {
      ok: false,
      error: "Terlalu banyak membuat undangan. Coba lagi dalam 1 jam.",
    };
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

  const { data: revoked, error } = await supabase
    .from("invites")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", input.inviteId)
    .is("used_at", null)
    .is("revoked_at", null)
    .select("id");

  if (error) {
    return { ok: false, error: "Gagal mencabut undangan. Coba lagi." };
  }

  if (!revoked || revoked.length === 0) {
    return {
      ok: false,
      error: "Undangan tidak ditemukan atau sudah tidak aktif.",
    };
  }

  return { ok: true };
}

// Menerima undangan lewat POST (form action), bukan GET, agar pratinjau tautan
// atau render ganda tidak menghabiskan kuota sekali pakai.
export async function acceptInviteAction(formData: FormData): Promise<void> {
  const token = String(formData.get("token") ?? "");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const nextPath = `/invite/${encodeURIComponent(token)}`;

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }

  const { data, error } = await supabase.rpc("accept_invite", {
    p_token_hash: hashInviteToken(token),
  });

  if (error || !data) {
    redirect(
      `${nextPath}?error=${inviteErrorCode(error?.message)}`,
    );
  }

  redirect(`/garages/${data}`);
}
