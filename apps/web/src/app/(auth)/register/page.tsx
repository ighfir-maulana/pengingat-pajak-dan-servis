import type { Metadata } from "next";
import Link from "next/link";

import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = { title: "Daftar · GarasiKita" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
      <div className="space-y-6">
        <div className="space-y-1">
          <p
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: "#006c4a" }}
          >
            Daftar
          </p>
          <h1 className="text-2xl font-bold text-slate-900">Daftar</h1>
          <p className="text-sm text-slate-600">
            Sudah punya akun?{" "}
            <Link
              href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}
              className="text-primary underline-offset-4 hover:underline"
            >
              Masuk
            </Link>
          </p>
        </div>
        <RegisterForm next={next} />
      </div>
    </main>
  );
}
