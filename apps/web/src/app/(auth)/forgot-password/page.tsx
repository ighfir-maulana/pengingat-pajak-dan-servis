import type { Metadata } from "next";
import Link from "next/link";

import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = { title: "Lupa password · GarasiKita" };

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Lupa password"
      description="Masukkan email akunmu. Kami akan mengirim link untuk membuat password baru."
      showPrivacyLink={false}
    >
      <ForgotPasswordForm />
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
