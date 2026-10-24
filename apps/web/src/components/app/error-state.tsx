"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
      <h1 className="text-xl font-semibold tracking-tight">
        Terjadi kesalahan
      </h1>
      <p className="text-muted-foreground text-sm">
        Coba lagi sebentar.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={onRetry}>Coba lagi</Button>
        <Button asChild variant="outline">
          <Link href="/garages">Kembali</Link>
        </Button>
      </div>
    </div>
  );
}
