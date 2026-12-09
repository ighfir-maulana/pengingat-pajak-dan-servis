import type { Metadata } from "next";
import Link from "next/link";

import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Masuk · GarasiKita" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  const deleted = params.deleted === "1";

  return (
    <AuthShell
      title="Masuk"
      description={
        <>
          Belum punya akun?{" "}
          <Link
            href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}
            className="text-brand font-bold underline-offset-4 hover:underline"
          >
            Daftar
          </Link>
        </>
      }
    >
      {deleted ? (
        <p className="bg-cream border-cream-line text-ink-warm mb-5 rounded-xl border p-3 text-sm font-semibold">
          Akun kamu sudah dihapus.
        </p>
      ) : null}
      <LoginForm next={next} />
    </AuthShell>
  );
}
