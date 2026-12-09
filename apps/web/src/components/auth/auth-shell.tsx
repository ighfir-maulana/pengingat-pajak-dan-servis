import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

// Kerangka halaman masuk, daftar, lupa/reset password, dan kebijakan privasi
// (DESIGN.md bagian 6.4): header navy, pita bertitik berisi judul, lalu kartu
// putih yang menimpa tepi bawah pita.
export function AuthShell({
  title,
  description,
  children,
  wide = false,
  showPrivacyLink = true,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  /** Kartu lebih lebar untuk teks panjang (kebijakan privasi). */
  wide?: boolean;
  showPrivacyLink?: boolean;
}) {
  return (
    <div className="bg-background min-h-dvh">
      <header className="bg-hero-bg h-14">
        <div className="mx-auto flex h-full max-w-3xl items-center justify-between px-4">
          <Link
            href="/"
            className="focus-visible:ring-brand flex items-center gap-2 rounded-md text-lg font-extrabold tracking-tight text-white focus-visible:ring-2 focus-visible:outline-none"
          >
            <span aria-hidden className="bg-brand size-2.5 rounded-[3px]" />
            GarasiKita
          </Link>
          <Link
            href="/"
            className="text-on-dark focus-visible:ring-brand rounded-md text-sm font-semibold underline-offset-4 hover:text-white hover:underline focus-visible:ring-2 focus-visible:outline-none"
          >
            Beranda
          </Link>
        </div>
      </header>

      <div className="dotted-dark px-4 pt-8 pb-24 text-white">
        <div className={cn("mx-auto", wide ? "max-w-2xl" : "max-w-md")}>
          <h1 className="headline-lg">{title}</h1>
          {description ? (
            <div className="text-on-dark mt-2 text-sm leading-relaxed">
              {description}
            </div>
          ) : null}
        </div>
      </div>

      <main
        className={cn(
          "mx-auto -mt-16 px-4 pb-12",
          wide ? "max-w-2xl" : "max-w-md",
        )}
      >
        <div className="bg-card shadow-elev-2 rounded-3xl border p-5 sm:p-7">
          {children}
        </div>
        {showPrivacyLink ? (
          <p className="mt-6 text-center text-sm">
            <Link
              href="/privacy"
              className="text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
            >
              Kebijakan privasi
            </Link>
          </p>
        ) : null}
      </main>
    </div>
  );
}
