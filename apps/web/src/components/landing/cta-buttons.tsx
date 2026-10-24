import Link from "next/link";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// CTA yang dipakai di hero dan penutup (PRD 6.11).
export function CtaButtons({
  isLoggedIn,
  quotaOpen,
  className,
}: {
  isLoggedIn: boolean;
  quotaOpen: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-center",
        className,
      )}
    >
      {isLoggedIn ? (
        <Button asChild size="lg">
          <Link href="/garages">Buka garasi</Link>
        </Button>
      ) : quotaOpen ? (
        <Button asChild size="lg">
          <Link href="/register">Daftar gratis</Link>
        </Button>
      ) : (
        <Button asChild size="lg">
          <Link href="/login">Masuk</Link>
        </Button>
      )}
      <Button asChild size="lg" variant="outline">
        <Link href="#cara-kerja">Lihat cara kerjanya</Link>
      </Button>
    </div>
  );
}
