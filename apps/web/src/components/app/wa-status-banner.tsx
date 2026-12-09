import { MessageCircle } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

// Banner dasbor bila nomor WhatsApp belum terverifikasi (DESIGN.md bagian 5).
export function WaStatusBanner() {
  return (
    <div
      role="status"
      className="bg-cream border-cream-line text-ink-warm flex flex-col gap-3 rounded-2xl border px-4 py-3 sm:flex-row sm:items-center sm:gap-4"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="bg-primary text-brand flex size-9 shrink-0 items-center justify-center rounded-full">
          <MessageCircle className="size-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-extrabold">WhatsApp belum terhubung</p>
          <p className="text-xs leading-relaxed">
            Pengingat dikirim lewat email sampai nomormu diverifikasi.
          </p>
        </div>
      </div>
      <Button asChild size="sm" className="h-10 w-full sm:w-auto">
        <Link href="/verify-wa">Verifikasi sekarang</Link>
      </Button>
    </div>
  );
}
