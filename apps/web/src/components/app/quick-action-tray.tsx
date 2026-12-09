import { Plus, Settings, Users } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

// Aksi cepat khusus mobile di halaman garasi (DESIGN.md bagian 5.7).
export function QuickActionTray({ garageId }: { garageId: string }) {
  return (
    <nav
      aria-label="Aksi cepat"
      className="bg-card fixed inset-x-0 bottom-0 z-40 border-t shadow-elev-2 md:hidden"
      style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
    >
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 pt-4">
        <Button asChild variant="accent" className="h-11 flex-1">
          <Link href={`/garages/${garageId}/vehicles/new`}>
            <Plus className="size-5" aria-hidden />
            Tambah kendaraan
          </Link>
        </Button>
        <Button asChild variant="outline" size="icon" className="size-11">
          <Link href={`/garages/${garageId}/members`} aria-label="Anggota">
            <Users className="size-5" aria-hidden />
          </Link>
        </Button>
        <Button asChild variant="outline" size="icon" className="size-11">
          <Link href="/settings" aria-label="Pengaturan">
            <Settings className="size-5" aria-hidden />
          </Link>
        </Button>
      </div>
    </nav>
  );
}
