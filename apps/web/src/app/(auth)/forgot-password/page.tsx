import type { Metadata } from "next";
import Link from "next/link";

import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = { title: "Lupa password · GarasiKita" };

export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
      <div className="space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--ink-warm)" }}>
            Lupa Password
          </p>
          <h1 className="text-2xl font-bold text-slate-900">Lupa password</h1>
          <p className="text-sm text-slate-600">
            Masukkan email akun Anda. Kami akan mengirim link untuk membuat
            password baru.
          </p>
        </div>
        <ForgotPasswordForm />
        <p className="text-center text-sm">
          <Link
            href="/login"
            className="text-muted-foreground underline-offset-4 hover:underline"
          >
            Kembali ke masuk
          </Link>
        </p>
      </div>
    </main>
  );
}
