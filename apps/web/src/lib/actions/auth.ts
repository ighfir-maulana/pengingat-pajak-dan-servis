"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import type { AuthResult, RegisterInput } from "@/lib/validators/auth";
import { loginSchema, registerSchema } from "@/lib/validators/auth";
import { consumeRateLimit } from "@/lib/rate-limit";
import { safeNextPath } from "@/lib/safe-next";
import { getSignupStatusFresh } from "@/lib/signup-status.server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

async function requestIp(): Promise<string | null> {
  const store = await headers();
  // Vercel menetapkan x-vercel-forwarded-for/x-real-ip dari koneksi klien;
  // nilainya tidak bisa dipalsukan klien, jadi didahulukan.
  const vercel = store.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (vercel) {
    return vercel;
  }
  const real = store.get("x-real-ip")?.trim();
  if (real) {
    return real;
  }
  const forwarded = store.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first || store.get("x-real-ip") || null;
}

function appBaseUrl(): string {
  return (
    process.env.APP_URL?.replace(/\/$/, "") ??
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ??
    ""
  );
}

// Link verifikasi email mengarah ke halaman login dengan pesan sukses.
// URL ini harus terdaftar di Supabase → Authentication → URL Configuration.
function verifyRedirectUrl(): string | undefined {
  const base = appBaseUrl();
  return base ? `${base}/login?verified=1` : undefined;
}

// Supabase membatasi kirim ulang email ke alamat yang sama (sekitar 60 detik):
// "For security purposes, you can only request this after N seconds."
function resendWaitSeconds(message: string): number | null {
  const match = /only request this after (\d+) seconds?/i.exec(message);
  return match ? Number(match[1]) : null;
}

export async function registerAction(
  input: RegisterInput & { next?: string; captchaToken?: string },
): Promise<AuthResult> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data tidak valid.",
    };
  }

  const { displayName, email, password } = parsed.data;
  const admin = createAdminClient();

  // Pemeriksaan awal kuota. Penegakan utama tetap trigger di database.
  const status = await getSignupStatusFresh();
  if (status && (!status.open || status.used >= status.max)) {
    return {
      ok: false,
      error: status.open
        ? "Kuota pengguna saat ini sudah penuh."
        : "Pendaftaran ditutup sementara.",
    };
  }

  if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !input.captchaToken) {
    return { ok: false, error: "Selesaikan verifikasi captcha dulu." };
  }

  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName },
      captchaToken: input.captchaToken,
      emailRedirectTo: verifyRedirectUrl(),
    },
  });

  if (error) {
    if (
      /SIGNUP_QUOTA_REACHED|database error (saving|creating) new user/i.test(
        error.message,
      )
    ) {
      const latest = await getSignupStatusFresh();
      if (latest && (!latest.open || latest.used >= latest.max)) {
        return {
          ok: false,
          error: latest.open
            ? "Kuota pengguna saat ini sudah penuh."
            : "Pendaftaran ditutup sementara.",
        };
      }
    }
    if (/captcha/i.test(error.message)) {
      return {
        ok: false,
        error: "Verifikasi captcha gagal. Selesaikan verifikasi lalu coba lagi.",
      };
    }
    if (/email address .* is invalid|email_address_invalid/i.test(error.message)) {
      return { ok: false, error: "Email tidak valid atau tidak didukung." };
    }
    const wait = resendWaitSeconds(error.message);
    if (wait !== null) {
      return {
        ok: false,
        error: `Email verifikasi baru saja dikirim. Cek kotak masuk dan folder Spam, atau tunggu ${wait} detik untuk meminta lagi.`,
      };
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

  // Supabase mengembalikan user palsu (identities kosong) bila email sudah
  // terdaftar, untuk mencegah enumerasi. Pastikan user benar-benar ada.
  const { data: realUser, error: realUserError } =
    await admin.auth.admin.getUserById(data.user.id);
  if (realUserError || !realUser?.user) {
    return {
      ok: false,
      error: "Email ini sudah terdaftar. Silakan masuk.",
    };
  }

  // Pastikan profile ada (trigger handle_new_user terkadang tidak jalan,
  // mis. pada project yang migrasinya belum lengkap). Upsert aman.
  await admin.from("profiles").upsert(
    {
      id: data.user.id,
      display_name: displayName,
    },
    { onConflict: "id" },
  );

  // Persetujuan privasi disimpan server-side (belum tentu ada sesi bila
  // konfirmasi email diaktifkan), jadi memakai client admin.
  const { error: consentError } = await admin.from("consents").upsert(
    { user_id: data.user.id, kind: "privacy_v1" },
    { onConflict: "user_id,kind" },
  );

  if (consentError) {
    // Jangan tinggalkan akun tanpa persetujuan privasi.
    await admin.auth.admin.deleteUser(data.user.id).catch(() => {});
    return {
      ok: false,
      error: "Pendaftaran berhasil, tetapi gagal menyimpan persetujuan. Coba lagi.",
    };
  }

  // Bila konfirmasi email nonaktif, Supabase langsung memberi sesi.
  if (data.session) {
    redirect(safeNextPath(input.next) ?? "/verify-wa");
  }

  return {
    ok: true,
    message: "Pendaftaran berhasil. Cek email untuk konfirmasi, lalu masuk.",
  };
}

// Kirim ulang email verifikasi pendaftaran. Jawaban sukses dibuat sama untuk
// email terdaftar maupun tidak, agar tidak bisa dipakai menebak akun.
export async function resendVerificationAction(input: {
  email: string;
  captchaToken?: string;
}): Promise<AuthResult> {
  const parsed = loginSchema.pick({ email: true }).safeParse({
    email: input.email,
  });
  if (!parsed.success) {
    return { ok: false, error: "Email tidak valid." };
  }
  if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !input.captchaToken) {
    return { ok: false, error: "Selesaikan verifikasi captcha dulu." };
  }

  const email = parsed.data.email.toLowerCase();
  const admin = createAdminClient();
  const ip = await requestIp();
  if (
    !(await consumeRateLimit(
      admin,
      "resendVerification",
      `${email}|${ip ?? "-"}`,
    ))
  ) {
    return {
      ok: false,
      error: "Terlalu banyak permintaan. Coba lagi dalam 1 jam.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: {
      emailRedirectTo: verifyRedirectUrl(),
      captchaToken: input.captchaToken,
    },
  });

  if (error) {
    const wait = resendWaitSeconds(error.message);
    if (wait !== null) {
      return {
        ok: false,
        error: `Tunggu ${wait} detik sebelum meminta email lagi.`,
      };
    }
    if (/captcha/i.test(error.message)) {
      return {
        ok: false,
        error: "Verifikasi captcha gagal. Selesaikan verifikasi lalu coba lagi.",
      };
    }
    if (/rate limit|too many/i.test(error.message)) {
      return {
        ok: false,
        error: "Terlalu banyak permintaan email. Coba lagi beberapa saat.",
      };
    }
    // Error lain (mis. email sudah terverifikasi) tidak dibedakan.
  }

  return {
    ok: true,
    message: "Bila email terdaftar dan belum diverifikasi, link baru sudah dikirim.",
  };
}

export async function requestPasswordReset(
  email: string,
  captchaToken?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = loginSchema.pick({ email: true }).safeParse({ email });
  if (!parsed.success) {
    return { ok: false, error: "Email tidak valid." };
  }

  const supabase = await createClient();
  const appUrl = appBaseUrl();
  const redirectTo = appUrl ? `${appUrl}/reset-password` : undefined;

  const { error } = await supabase.auth.resetPasswordForEmail(
    parsed.data.email,
    {
      redirectTo,
      captchaToken,
    } as Parameters<typeof supabase.auth.resetPasswordForEmail>[1],
  );

  if (error) {
    if (/captcha/i.test(error.message)) {
      return {
        ok: false,
        error: "Verifikasi captcha gagal. Selesaikan verifikasi lalu coba lagi.",
      };
    }
    if (/rate limit|too many/i.test(error.message)) {
      return {
        ok: false,
        error: "Terlalu banyak permintaan email. Coba lagi beberapa saat.",
      };
    }
    return { ok: false, error: "Gagal mengirim email reset. Coba lagi." };
  }

  return { ok: true };
}

export async function loginAction(input: {
  email: string;
  password: string;
  next?: string;
  captchaToken?: string;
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

  if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !input.captchaToken) {
    return { ok: false, error: "Selesaikan verifikasi captcha dulu." };
  }

  const admin = createAdminClient();
  const ip = await requestIp();
  // Batas per email digabung dengan IP: pihak lain tidak bisa menghabiskan
  // jatah login korban dari jaringan lain (penguncian akun).
  const allowed = await consumeRateLimit(
    admin,
    "login",
    `${parsed.data.email.toLowerCase()}|${ip ?? "-"}`,
  );
  if (!allowed) {
    return {
      ok: false,
      error: "Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit.",
    };
  }

  // Lapisan kedua per IP. Bergantung pada proxy tepercaya (Vercel) yang
  // menimpa X-Forwarded-For; bila header tidak ada, pemeriksaan dilewati.
  if (ip) {
    const ipAllowed = await consumeRateLimit(admin, "loginIp", ip);
    if (!ipAllowed) {
      return {
        ok: false,
        error:
          "Terlalu banyak percobaan masuk dari jaringan ini. Coba lagi dalam 15 menit.",
      };
    }
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { captchaToken: input.captchaToken },
  });

  if (error) {
    if (/captcha/i.test(error.message)) {
      return {
        ok: false,
        error: "Verifikasi keamanan gagal. Selesaikan verifikasi lalu coba lagi.",
      };
    }
    if (/email not confirmed/i.test(error.message)) {
      return {
        ok: false,
        error: "Email belum dikonfirmasi. Klik link verifikasi di email (cek juga folder Spam), lalu coba lagi.",
      };
    }
    if (/rate limit|too many/i.test(error.message)) {
      return {
        ok: false,
        error: "Terlalu banyak percobaan masuk. Coba lagi nanti.",
      };
    }
    if (/invalid login credentials|invalid credentials/i.test(error.message)) {
      return { ok: false, error: "Email atau password salah." };
    }
    return { ok: false, error: "Gagal masuk. Coba lagi sebentar." };
  }

  // Tujuan eksplisit (mis. link undangan) diprioritaskan.
  const next = safeNextPath(input.next);
  if (next) {
    redirect(next);
  }

  // PRD 6.1: pengguna tanpa nomor WA terverifikasi diarahkan ke /verify-wa.
  const { data: profile } = await supabase
    .from("profiles")
    .select("wa_verified_at")
    .eq("id", data.user.id)
    .maybeSingle();

  redirect(profile?.wa_verified_at ? "/garages" : "/verify-wa");
}

export async function logoutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
