import type { Metadata } from "next";
import Link from "next/link";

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
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
      <div className="space-y-6">
        {deleted ? (
          <p className="bg-muted rounded-md border p-3 text-sm">
            Akun kamu sudah dihapus.
          </p>
        ) : null}
        <Link
          href="/"
          className="text-muted-foreground inline-flex items-center gap-1 text-sm underline-offset-4 hover:underline"
        >
          ← Kembali ke beranda
        </Link>
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-slate-900">Masuk</h1>
          <p className="text-sm text-slate-600">
            Belum punya akun?{" "}
            <Link
              href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}
              className="text-primary underline-offset-4 hover:underline"
            >
              Daftar
            </Link>
          </p>
        </div>
        <LoginForm next={next} />
        <p className="text-center text-sm">
          <Link
            href="/privacy"
            className="text-muted-foreground underline-offset-4 hover:underline"
          >
            Kebijakan privasi
          </Link>
        </p>
      </div>
    </main>
  );
}
