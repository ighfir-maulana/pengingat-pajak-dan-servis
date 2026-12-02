"use server";

import { createClient } from "@/lib/supabase/server";
import {
  changeEmailSchema,
  changePasswordSchema,
  type ChangeEmailInput,
  type ChangePasswordInput,
} from "@/lib/validators/account";

export type AccountActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

function appUrl(): string | null {
  const value =
    process.env.APP_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "";
  const trimmed = value.replace(/\/$/, "");
  return trimmed || null;
}

// Password baru diubah lewat sesi aktif (updateUser). Tidak perlu password
// lama karena Supabase tidak memverifikasinya tanpa opsi tambahan.
export async function changePassword(
  input: ChangePasswordInput,
): Promise<AccountActionResult> {
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data tidak valid.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    if (/should be different|same password/i.test(error.message)) {
      return {
        ok: false,
        error: "Password baru harus berbeda dari password lama.",
      };
    }
    if (/weak|too short|password/i.test(error.message)) {
      return {
        ok: false,
        error: "Password terlalu lemah. Gunakan minimal 8 karakter.",
      };
    }
    if (/captcha/i.test(error.message)) {
      return {
        ok: false,
        error: "Verifikasi keamanan gagal. Muat ulang halaman lalu coba lagi.",
      };
    }
    return { ok: false, error: "Gagal mengubah password. Coba lagi." };
  }

  return { ok: true, message: "Password berhasil diubah." };
}

// Perubahan email butuh konfirmasi lewat tautan yang dikirim Supabase.
export async function changeEmail(
  input: ChangeEmailInput,
): Promise<AccountActionResult> {
  const parsed = changeEmailSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Email tidak valid.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };
  }

  if (user.email?.toLowerCase() === parsed.data.email.toLowerCase()) {
    return { ok: false, error: "Email baru sama dengan email saat ini." };
  }

  const base = appUrl();
  const { error } = await supabase.auth.updateUser(
    { email: parsed.data.email },
    base ? { emailRedirectTo: `${base}/login` } : undefined,
  );

  if (error) {
    if (/already registered|already exists|email exists/i.test(error.message)) {
      return { ok: false, error: "Email sudah digunakan akun lain." };
    }
    if (/rate limit|too many/i.test(error.message)) {
      return {
        ok: false,
        error: "Terlalu banyak permintaan email. Coba lagi beberapa saat.",
      };
    }
    if (/invalid email|email_address_invalid/i.test(error.message)) {
      return { ok: false, error: "Email tidak valid atau tidak didukung." };
    }
    if (/captcha/i.test(error.message)) {
      return {
        ok: false,
        error: "Verifikasi keamanan gagal. Muat ulang halaman lalu coba lagi.",
      };
    }
    return { ok: false, error: "Gagal mengubah email. Coba lagi." };
  }

  return {
    ok: true,
    message:
      "Tautan konfirmasi sudah dikirim. Cek inbox email lama dan email baru, lalu masuk kembali dengan email baru.",
  };
}
