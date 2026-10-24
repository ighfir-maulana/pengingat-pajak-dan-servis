import type { Metadata } from "next";
import Link from "next/link";

import { ChatMockup } from "@/components/landing/chat-mockup";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Garasi Keluarga — Pengingat pajak dan servis kendaraan",
  description:
    "Pengingat otomatis lewat WhatsApp untuk semua motor dan mobil di rumah. Balas satu kata, selesai.",
};

// Data contoh hanya untuk development sampai signup_status() tersedia (T4.6).
const DEV_SIGNUP_STATUS = { used: 12, max: 30, open: true } as const;

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isLoggedIn = user !== null;

  const signupStatus =
    process.env.NODE_ENV === "development" ? DEV_SIGNUP_STATUS : null;
  const quotaOpen =
    signupStatus === null ||
    (signupStatus.open && signupStatus.used < signupStatus.max);
  const showCounter = signupStatus !== null && quotaOpen;

  return (
    <div className="min-h-dvh">
      <a
        href="#konten"
        className="focus:bg-background focus:ring-ring sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:px-3 focus:py-2 focus:text-sm focus:ring-2 focus:ring-offset-2"
      >
        Lewati ke konten
      </a>

      <header className="bg-background sticky top-0 z-40 h-14 border-b">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <Link href="/" className="truncate text-sm font-semibold">
            Garasi Keluarga
          </Link>
          <Button
            asChild
            size="sm"
            variant={isLoggedIn ? "default" : "outline"}
          >
            <Link href={isLoggedIn ? "/garages" : "/login"}>
              {isLoggedIn ? "Buka garasi" : "Masuk"}
            </Link>
          </Button>
        </div>
      </header>

      <main id="konten">
        <section className="from-accent-soft to-background bg-linear-to-b">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-2 lg:items-center">
            <div className="space-y-6">
              <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                Pajak dan servis kendaraan keluarga, tak lagi terlewat.
              </h1>
              <p className="text-muted-foreground max-w-xl text-lg">
                Pengingat otomatis lewat WhatsApp untuk semua motor dan mobil
                di rumah. Balas satu kata, selesai.
              </p>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                {isLoggedIn ? (
                  <Button asChild size="lg">
                    <Link href="/garages">Buka garasi</Link>
                  </Button>
                ) : quotaOpen ? (
                  <Button asChild size="lg">
                    <Link href="/register">Daftar gratis</Link>
                  </Button>
                ) : (
                  <Button asChild size="lg">
                    <Link href="/login">Masuk</Link>
                  </Button>
                )}
                <Button asChild size="lg" variant="outline">
                  <Link href="#cara-kerja">Lihat cara kerjanya</Link>
                </Button>
              </div>

              {!isLoggedIn && !quotaOpen && signupStatus ? (
                <p className="text-muted-foreground text-sm">
                  {signupStatus.open
                    ? "Kuota penuh untuk saat ini."
                    : "Pendaftaran ditutup sementara."}
                </p>
              ) : null}

              {!isLoggedIn && showCounter && signupStatus ? (
                <div className="max-w-sm space-y-1.5">
                  <p className="text-muted-foreground text-sm">
                    {signupStatus.used} dari {signupStatus.max} tempat terisi
                  </p>
                  <div
                    role="progressbar"
                    aria-label="Kuota pendaftaran"
                    aria-valuemin={0}
                    aria-valuemax={signupStatus.max}
                    aria-valuenow={signupStatus.used}
                    className="bg-muted h-1.5 w-full overflow-hidden rounded-full"
                  >
                    <div
                      className="bg-primary h-full rounded-full"
                      style={{
                        width: `${Math.min(
                          100,
                          (signupStatus.used / signupStatus.max) * 100,
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              ) : null}
            </div>

            <div className="flex justify-center lg:justify-end">
              <ChatMockup />
            </div>
          </div>
        </section>

        {/* Target gulir CTA; bagian cara kerja diisi pada T3.8. */}
        <div id="cara-kerja" className="scroll-mt-20" />
      </main>
    </div>
  );
}
