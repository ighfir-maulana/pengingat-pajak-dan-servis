import { MessageCircle } from "lucide-react";
import Link from "next/link";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

// Banner dasbor bila nomor WhatsApp belum terverifikasi (DESIGN.md bagian 5).
export function WaStatusBanner() {
  return (
    <Alert>
      <MessageCircle className="size-4" />
      <AlertTitle>Nomor WhatsApp belum terverifikasi</AlertTitle>
      <AlertDescription>
        <p>
          Pengingat akan dikirim lewat email sampai nomor WhatsApp kamu
          diverifikasi.
        </p>
        <Button asChild size="sm" className="mt-3">
          <Link href="/verify-wa">Verifikasi sekarang</Link>
        </Button>
      </AlertDescription>
    </Alert>
  );
}
