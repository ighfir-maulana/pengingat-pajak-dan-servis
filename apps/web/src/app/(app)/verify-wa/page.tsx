import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app/page-header";
import { WaVerificationFlow } from "@/components/wa/wa-verification-flow";

export const metadata: Metadata = {
  title: "Verifikasi WhatsApp · GarasiKita",
};

export default function VerifyWaPage() {
  return (
    <div className="mx-auto max-w-md space-y-6">
      <PageHeader
        title="Verifikasi WhatsApp"
        description="Agar pengingat bisa dikirim ke nomormu."
      />
      <WaVerificationFlow />
      <Link
        href="/garages"
        className="text-muted-foreground hover:text-foreground mx-auto flex min-h-11 w-fit items-center text-sm underline-offset-4 hover:underline"
      >
        Lewati untuk sekarang
      </Link>
    </div>
  );
}
