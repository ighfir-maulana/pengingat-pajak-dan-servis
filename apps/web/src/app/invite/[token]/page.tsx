import type { Metadata } from "next";
import Link from "next/link";

import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { acceptInviteAction } from "@/lib/actions/invites";
import { getInvitePreview } from "@/lib/invite-preview.server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Undangan · GarasiKita" };

const ERROR_MESSAGES: Record<string, string> = {
  notfound: "Undangan tidak ditemukan. Pastikan link disalin utuh.",
  used: "Undangan ini sudah dipakai. Setiap link hanya berlaku sekali.",
  revoked: "Undangan ini sudah dicabut.",
  expired: "Undangan ini sudah kedaluwarsa.",
  unknown: "Undangan tidak bisa dipakai. Coba lagi sebentar lagi.",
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
  const [
    {
      data: { user },
    },
    preview,
  ] = await Promise.all([supabase.auth.getUser(), getInvitePreview(token)]);

  const errorCode =
    typeof error === "string"
      ? error
      : preview.status === "valid"
        ? null
        : preview.status;

  if (errorCode !== null || preview.status !== "valid") {
    return (
      <AuthShell title="Undangan tidak bisa dipakai">
        <div className="space-y-4">
          <p className="text-sm leading-relaxed">
            {ERROR_MESSAGES[errorCode ?? "unknown"] ?? ERROR_MESSAGES.unknown}{" "}
            Minta link baru ke Owner garasi bila perlu.
          </p>
          <Button asChild className="w-full">
            <Link href={user ? "/garages" : "/"}>
              {user ? "Ke garasi saya" : "Ke beranda"}
            </Link>
          </Button>
        </div>
      </AuthShell>
    );
  }

  const nextPath = `/invite/${encodeURIComponent(token)}`;

  return (
    <AuthShell
      title="Undangan garasi"
      description="GarasiKita mengingatkan pajak, STNK, dan servis kendaraan keluarga lewat WhatsApp."
    >
      <div className="space-y-5">
        <div>
          <p className="text-muted-foreground text-sm">
            Kamu diundang bergabung ke
          </p>
          <h2 className="headline-md text-primary wrap-anywhere">
            {preview.garageName}
          </h2>
          <p className="mt-2 text-sm leading-relaxed">
            Sebagai Member, kamu bisa melihat kendaraan di garasi ini dan
            menerima pengingatnya.
          </p>
        </div>

        {user ? (
          <form action={acceptInviteAction}>
            <input type="hidden" name="token" value={token} />
            <Button type="submit" variant="accent" className="w-full">
              Terima undangan
            </Button>
          </form>
        ) : (
          <div className="space-y-2">
            <Button asChild variant="accent" className="w-full">
              <Link href={`/register?next=${encodeURIComponent(nextPath)}`}>
                Daftar dan gabung
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link href={`/login?next=${encodeURIComponent(nextPath)}`}>
                Sudah punya akun? Masuk
              </Link>
            </Button>
          </div>
        )}
      </div>
    </AuthShell>
  );
}
