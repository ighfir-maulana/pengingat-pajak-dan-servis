"use server";

import { redirect } from "next/navigation";

import type { AuthResult, RegisterInput } from "@/lib/validators/auth";
import { loginSchema, registerSchema } from "@/lib/validators/auth";
import { consumeRateLimit } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function registerAction(
  input: RegisterInput & { next?: string },
): Promise<AuthResult> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data tidak valid.",
    };
  }

  const { displayName, email, password } = parsed.data;
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName } },
  });

  if (error) {
    if (/email address .* is invalid|email_address_invalid/i.test(error.message)) {
      return { ok: false, error: "Email tidak valid atau tidak didukung." };
    }
    if (/email rate limit|over_email_send_rate_limit/i.test(error.message)) {
      return {
        ok: false,
        error: "Terlalu banyak percobaan email. Coba lagi nanti.",
      };
    }
    if (/already registered|already exists|user already/i.test(error.message)) {
      return { ok: false, error: "Email sudah terdaftar. Silakan masuk." };
    }
    return { ok: false, error: "Pendaftaran gagal. Coba lagi sebentar." };
  }

  if (!data.user) {
    return { ok: false, error: "Pendaftaran gagal. Coba lagi sebentar." };
  }

  // Persetujuan privasi disimpan server-side (belum tentu ada sesi bila
  // konfirmasi email diaktifkan), jadi memakai client admin.
  const admin = createAdminClient();
  const { error: consentError } = await admin.from("consents").upsert(
    { user_id: data.user.id, kind: "privacy_v1" },
    { onConflict: "user_id,kind" },
  );

  if (consentError) {
    return {
      ok: false,
      error: "Pendaftaran berhasil, tetapi gagal menyimpan persetujuan. Coba lagi.",
    };
  }

  // Bila konfirmasi email nonaktif, Supabase langsung memberi sesi.
  if (data.session) {
    const target =
      input.next && input.next.startsWith("/") ? input.next : "/garages";
    redirect(target);
  }

  return {
    ok: true,
    message: "Pendaftaran berhasil. Cek email untuk konfirmasi, lalu masuk.",
  };
}

export async function loginAction(input: {
  email: string;
  password: string;
  next?: string;
}): Promise<AuthResult> {
  const parsed = loginSchema.safeParse({
    email: input.email,
    password: input.password,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data tidak valid.",
    };
  }

  const admin = createAdminClient();
  const allowed = await consumeRateLimit(
    admin,
    "login",
    parsed.data.email.toLowerCase(),
  );
  if (!allowed) {
    return {
      ok: false,
      error: "Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    if (/email not confirmed/i.test(error.message)) {
      return {
        ok: false,
        error: "Email belum dikonfirmasi. Cek kotak masuk lalu coba lagi.",
      };
    }
    return { ok: false, error: "Email atau password salah." };
  }

  const next = input.next;
  const target = next && next.startsWith("/") ? next : "/garages";
  redirect(target);
}

export async function logoutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
