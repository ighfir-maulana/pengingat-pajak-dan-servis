"use server";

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

  const { error } = await supabase
    .from("profiles")
    .update({ display_name: parsed.data.displayName })
    .eq("id", user.id);

  if (error) {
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

  const { error } = await supabase
    .from("profiles")
    .update({ email_reminders: input.enabled })
    .eq("id", user.id);

  if (error) {
    return { ok: false, error: "Gagal menyimpan preferensi. Coba lagi." };
  }

  return { ok: true };
}
