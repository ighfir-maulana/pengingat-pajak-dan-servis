import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Tidak berwenang · Garasi Keluarga",
};

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
      <h1 className="text-xl font-semibold tracking-tight">
        Kamu tidak punya akses ke halaman ini
      </h1>
      <p className="text-muted-foreground text-sm">
        Halaman ini hanya untuk anggota garasi tersebut.
      </p>
      <Button asChild>
        <Link href="/garages">Kembali</Link>
      </Button>
    </div>
  );
}
