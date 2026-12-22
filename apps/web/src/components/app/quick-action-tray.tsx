"use client";

import { Plus, Settings, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { PendingIcon } from "@/components/app/pending-icon";
import { Button } from "@/components/ui/button";

// Aksi cepat untuk mobile dan tablet di halaman garasi (DESIGN.md bagian 5.8).
// Disembunyikan di formulir kendaraan: tombol kuningnya mudah disangka tombol
// simpan, dan mengetuknya membuang isian.
export function QuickActionTray({ garageId }: { garageId: string }) {
  const pathname = usePathname();
  if (/\/vehicles\/(new|[^/]+\/edit)$/.test(pathname)) {
    return null;
  }

  // Pada teks sangat besar pintasan ikon disembunyikan; tujuannya tetap ada di
  // tab Anggota dan menu akun.
  return (
    <nav
      aria-label="Aksi cepat"
      className="bg-card fixed inset-x-0 bottom-0 z-40 border-t shadow-elev-2 lg:hidden"
      style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
    >
      <div className="@container mx-auto flex max-w-7xl items-center gap-2 px-4 pt-4 md:px-8">
        <Button asChild variant="accent" className="h-auto min-h-11 flex-1 px-3 whitespace-normal">
          <Link href={`/garages/${garageId}/vehicles/new`}>
            <PendingIcon>
              <Plus className="size-5" aria-hidden />
            </PendingIcon>
            Tambah kendaraan
          </Link>
        </Button>
        <Button asChild variant="outline" size="icon" className="hidden @min-[17rem]:inline-flex">
          <Link href={`/garages/${garageId}/members`} aria-label="Anggota">
            <Users className="size-5" aria-hidden />
          </Link>
        </Button>
        <Button asChild variant="outline" size="icon" className="hidden @min-[17rem]:inline-flex">
          <Link href="/settings" aria-label="Pengaturan">
            <Settings className="size-5" aria-hidden />
          </Link>
        </Button>
      </div>
    </nav>
  );
}
