import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = { title: "Reset password · GarasiKita" };

export default function ResetPasswordPage() {
  return (
    <AuthShell
      title="Buat password baru"
      description="Masukkan password baru untuk akunmu."
      showPrivacyLink={false}
    >
      <Suspense
        fallback={<p className="text-muted-foreground text-sm">Memuat...</p>}
      >
        <ResetPasswordForm />
      </Suspense>
      <p className="mt-5 text-center text-sm">
        <Link
          href="/login"
          className="text-muted-foreground hover:text-foreground inline-flex min-h-11 items-center underline-offset-4 hover:underline"
        >
          Kembali ke masuk
        </Link>
      </p>
    </AuthShell>
  );
}
