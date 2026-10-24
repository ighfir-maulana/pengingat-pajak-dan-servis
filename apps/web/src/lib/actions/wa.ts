"use server";

import { normalizePhone } from "@garage/shared";

import { blindIndex, encrypt } from "@/lib/crypto";
import { consumeRateLimit } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { generateWaCode } from "@/lib/wa/code";

const CODE_TTL_MINUTES = 15;

export type CreateWaVerificationResult =
  | { ok: true; code: string; expiresAt: string }
  | { ok: false; error: string };

// anon/authenticated tidak punya GRANT ke wa_verifications maupun kolom
// nomor/verifikasi di profiles, jadi setelah memeriksa sesi kita menulis
// memakai client admin (ARCHITECTURE §6).
export async function createWaVerification(input: {
  phone: string;
}): Promise<CreateWaVerificationResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };
  }

  const normalized = normalizePhone(input.phone);
  if (!normalized) {
    return { ok: false, error: "Nomor tidak valid." };
  }

  const admin = createAdminClient();
  const allowed = await consumeRateLimit(admin, "waCode", user.id);
  if (!allowed) {
    return {
      ok: false,
      error: "Terlalu banyak permintaan kode. Coba lagi dalam 1 jam.",
    };
  }

  const code = generateWaCode();
  const expiresAt = new Date(
    Date.now() + CODE_TTL_MINUTES * 60 * 1000,
  ).toISOString();

  const nomorEnc = encrypt(normalized, "profiles.nomor_wa");
  const nomorHash = blindIndex(normalized, "wa");

  const { error: profileError } = await admin
    .from("profiles")
    .update({
      nomor_wa_enc: nomorEnc,
      nomor_wa_hash: nomorHash,
      wa_verified_at: null,
      wa_opt_out: false,
    })
    .eq("id", user.id);

  if (profileError) {
    return { ok: false, error: "Gagal menyimpan nomor. Coba lagi." };
  }

  // Satu kode aktif per pengguna.
  await admin
    .from("wa_verifications")
    .delete()
    .eq("user_id", user.id)
    .is("used_at", null);

  const { error: verificationError } = await admin
    .from("wa_verifications")
    .insert({ user_id: user.id, code, expires_at: expiresAt });

  if (verificationError) {
    return { ok: false, error: "Gagal membuat kode. Coba lagi." };
  }

  return { ok: true, code, expiresAt };
}

export async function getWaStatus(): Promise<{ verified: boolean }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { verified: false };
  }

  const { data } = await supabase
    .from("profiles")
    .select("wa_verified_at")
    .eq("id", user.id)
    .maybeSingle();

  return { verified: data?.wa_verified_at != null };
}
