import type { Metadata } from "next";
import Link from "next/link";

import { WaVerificationFlow } from "@/components/wa/wa-verification-flow";

export const metadata: Metadata = {
  title: "Verifikasi WhatsApp · GarasiKita",
};

export default function VerifyWaPage() {
  return (
    <div className="mx-auto max-w-md space-y-6">
      <div className="space-y-1">
        <p
          className="text-xs font-bold uppercase tracking-wider"
          style={{ color: "var(--ink-warm)" }}
        >
          Verifikasi WhatsApp
        </p>
        <h1 className="text-2xl font-bold text-slate-900">
          Verifikasi WhatsApp
        </h1>
        <p className="text-sm text-slate-600">
          Verifikasi nomor agar pengingat bisa dikirim lewat WhatsApp.
        </p>
      </div>
      <WaVerificationFlow />
      <Link
        href="/garages"
        className="text-muted-foreground hover:text-foreground mx-auto block w-fit text-sm underline-offset-4 hover:underline"
      >
        Lewati untuk sekarang
      </Link>
    </div>
  );
}
