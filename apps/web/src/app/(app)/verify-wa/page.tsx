import type { Metadata } from "next";

import { WaVerificationFlow } from "@/components/wa/wa-verification-flow";

export const metadata: Metadata = {
  title: "Verifikasi WhatsApp · Garasi Keluarga",
};

export default function VerifyWaPage() {
  return (
    <div className="mx-auto max-w-md space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Verifikasi WhatsApp
        </h1>
        <p className="text-muted-foreground text-sm">
          Verifikasi nomor agar pengingat bisa dikirim lewat WhatsApp.
        </p>
      </div>
      <WaVerificationFlow />
    </div>
  );
}
