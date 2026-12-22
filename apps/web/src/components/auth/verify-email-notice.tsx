"use client";

import { useEffect, useRef, useState } from "react";

type Notice = { kind: "ok" | "error"; text: string } | null;

// Supabase mengarahkan link verifikasi ke /login?verified=1. Bila link gagal
// (kedaluwarsa atau sudah dipakai), detail error ada di fragment URL (#error=...)
// yang hanya terbaca di browser.
export function VerifyEmailNotice({ verified }: { verified: boolean }) {
  const [notice, setNotice] = useState<Notice>(null);
  // Fragment dibaca sekali saja: efek bisa berjalan dua kali (StrictMode),
  // sementara fragment sudah dibersihkan pada run pertama.
  const initialHash = useRef<string | null>(null);

  useEffect(() => {
    initialHash.current ??= window.location.hash;
    const hash = new URLSearchParams(initialHash.current.slice(1));
    const errorCode = hash.get("error_code") ?? hash.get("error");
    let next: Notice = null;
    if (errorCode) {
      next = {
        kind: "error",
        text:
          errorCode === "otp_expired"
            ? "Link verifikasi sudah kedaluwarsa atau sudah dipakai. Coba masuk; bila email belum terverifikasi, kirim ulang email verifikasi dari sini."
            : "Link verifikasi tidak valid. Coba masuk; bila email belum terverifikasi, kirim ulang email verifikasi dari sini.",
      };
    } else if (verified) {
      next = {
        kind: "ok",
        text: "Email berhasil diverifikasi. Silakan masuk.",
      };
    }
    // Bersihkan token/error dari address bar.
    if (window.location.hash || window.location.search.includes("code=")) {
      const url = new URL(window.location.href);
      url.hash = "";
      url.searchParams.delete("code");
      window.history.replaceState(null, "", url.toString());
    }
    setNotice(next);
  }, [verified]);

  if (!notice) {
    return null;
  }
  return (
    <p
      role={notice.kind === "error" ? "alert" : "status"}
      className={
        notice.kind === "ok"
          ? "bg-cream border-cream-line text-ink-warm mb-5 rounded-xl border p-3 text-sm font-semibold"
          : "border-destructive/40 text-destructive mb-5 rounded-xl border p-3 text-sm font-semibold"
      }
    >
      {notice.text}
    </p>
  );
}
