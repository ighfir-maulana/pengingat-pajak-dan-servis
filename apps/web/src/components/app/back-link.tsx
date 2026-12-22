import { ChevronLeft } from "lucide-react";
import Link from "next/link";

import { PendingIcon } from "@/components/app/pending-icon";

// Tautan ke halaman induk (DESIGN.md bagian 6.1). Sengaja bukan riwayat
// browser: halaman bisa dibuka langsung dari tautan WhatsApp atau email.
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="text-muted-foreground hover:text-foreground hover:underline underline-offset-4 focus-visible:ring-ring -ml-1 inline-flex min-h-11 max-w-full items-center gap-1 rounded-md pr-2 text-sm font-semibold focus-visible:ring-2 focus-visible:outline-none"
    >
      <PendingIcon>
        <ChevronLeft className="size-5 shrink-0" aria-hidden />
      </PendingIcon>
      <span className="sr-only">Kembali ke </span>
      <span className="truncate">{label}</span>
    </Link>
  );
}
