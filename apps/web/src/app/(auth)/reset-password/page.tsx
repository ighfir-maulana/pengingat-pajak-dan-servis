import type { Metadata } from "next";
import { Suspense } from "react";

import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = { title: "Reset password · GarasiKita" };

export default function ResetPasswordPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
      <div className="space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--ink-warm)" }}>
            Reset Password
          </p>
          <h1 className="text-2xl font-bold text-slate-900">Buat password baru</h1>
          <p className="text-sm text-slate-600">
            Masukkan password baru untuk akun Anda.
          </p>
        </div>
        <Suspense fallback={<p className="text-sm text-muted-foreground">Memuat...</p>}>
          <ResetPasswordForm />
        </Suspense>
        <p className="text-center text-sm">
          <a
            href="/login"
            className="text-muted-foreground underline-offset-4 hover:underline"
          >
            Kembali ke masuk
          </a>
        </p>
      </div>
    </main>
  );
}
