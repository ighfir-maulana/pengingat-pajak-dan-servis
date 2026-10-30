"use server";

import { redirect } from "next/navigation";

import {
  deleteAccountData,
  isDeleteConfirmation,
} from "@/lib/account-deletion";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult, ProfileFormInput } from "@/lib/validators/profile";
import { profileFormSchema } from "@/lib/validators/profile";

// Nama dan email_reminders diubah dengan client pengguna: RLS membatasi ke
// baris sendiri dan GRANT kolom hanya mengizinkan dua kolom ini (ARCHITECTURE §6).
export async function updateProfile(
  input: ProfileFormInput,
): Promise<ActionResult> {
  const parsed = profileFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Nama tidak valid.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };
  }

  const { data: updated, error } = await supabase
    .from("profiles")
    .update({ display_name: parsed.data.displayName })
    .eq("id", user.id)
    .select("id");

  if (error || !updated || updated.length === 0) {
    return { ok: false, error: "Gagal menyimpan nama. Coba lagi." };
  }

  return { ok: true };
}

export async function updateEmailReminders(input: {
  enabled: boolean;
}): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };
  }

  const { data: updated, error } = await supabase
    .from("profiles")
    .update({ email_reminders: input.enabled })
    .eq("id", user.id)
    .select("id");

  if (error || !updated || updated.length === 0) {
    return { ok: false, error: "Gagal menyimpan preferensi. Coba lagi." };
  }

  return { ok: true };
}

// T8.2: hapus akun permanen setelah konfirmasi "HAPUS".
export async function deleteAccount(input: {
  confirmation: string;
}): Promise<ActionResult> {
  if (!isDeleteConfirmation(input.confirmation)) {
    return {
      ok: false,
      error: "Ketik HAPUS (huruf besar) untuk melanjutkan.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("nomor_wa_hash")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    return { ok: false, error: "Gagal memuat profil. Coba lagi." };
  }

  const admin = createAdminClient();
  const result = await deleteAccountData(
    admin,
    user.id,
    profile.nomor_wa_hash,
  );

  if (!result.ok) {
    return result;
  }

  await supabase.auth.signOut();
  redirect("/login?deleted=1");
}
