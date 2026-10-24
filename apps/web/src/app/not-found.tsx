import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-3 px-4 py-10 text-center">
      <h1 className="text-xl font-semibold tracking-tight">
        Halaman tidak ditemukan
      </h1>
      <p className="text-muted-foreground text-sm">
        Tautan mungkin salah atau sudah tidak berlaku.
      </p>
      <Button asChild>
        <Link href="/garages">Kembali</Link>
      </Button>
    </main>
  );
}
