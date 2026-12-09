import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { acceptInviteAction } from "@/lib/actions/invites";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Undangan · GarasiKita" };

const ERROR_MESSAGES: Record<string, string> = {
  notfound: "Undangan tidak ditemukan.",
  used: "Undangan ini sudah dipakai.",
  revoked: "Undangan ini sudah dicabut.",
  expired: "Undangan ini sudah kedaluwarsa.",
  unknown: "Undangan tidak bisa dipakai.",
};

export default async function InvitePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { token } = await params;
  const { error } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const nextPath = `/invite/${encodeURIComponent(token)}`;

  // Belum login: tawarkan masuk atau daftar, lalu kembali ke undangan ini.
  if (!user) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
        <div className="space-y-4">
          <div className="space-y-1">
            <p
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: "var(--ink-warm)" }}
            >
              Undangan Garasi
            </p>
            <h1 className="text-2xl font-bold text-slate-900">
              Undangan garasi
            </h1>
            <p className="text-sm text-slate-600">
              Masuk atau daftar untuk menerima undangan ini.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link href={`/login?next=${encodeURIComponent(nextPath)}`}>
                Masuk
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={`/register?next=${encodeURIComponent(nextPath)}`}>
                Daftar
              </Link>
            </Button>
          </div>
        </div>
      </main>
    );
  }

  const errorCode = typeof error === "string" ? error : undefined;
  if (errorCode) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
        <div className="space-y-4">
          <div className="space-y-1">
            <p
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: "var(--ink-warm)" }}
            >
              Undangan Tidak Valid
            </p>
            <h1 className="text-2xl font-bold text-slate-900">
              Undangan tidak bisa dipakai
            </h1>
            <p className="text-sm text-slate-600">
              {ERROR_MESSAGES[errorCode] ?? ERROR_MESSAGES.unknown}
            </p>
          </div>
          <Button asChild>
            <Link href="/garages">Kembali</Link>
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
      <div className="space-y-4">
        <div className="space-y-1">
          <p
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: "var(--ink-warm)" }}
          >
            Undangan Garasi
          </p>
          <h1 className="text-2xl font-bold text-slate-900">
            Undangan garasi
          </h1>
          <p className="text-sm text-slate-600">
            Terima undangan untuk bergabung sebagai Member.
          </p>
        </div>
        <form action={acceptInviteAction}>
          <input type="hidden" name="token" value={token} />
          <Button type="submit">Terima undangan</Button>
        </form>
      </div>
    </main>
  );
}
