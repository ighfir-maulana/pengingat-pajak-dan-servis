"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Menentukan halaman induk secara eksplisit agar tombol kembali selalu menuju
// tempat yang masuk akal, termasuk saat halaman dibuka langsung dari tautan.
function parentPath(pathname: string): string | null {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0) {
    return null;
  }
  if (parts[0] !== "garages") {
    return "/garages";
  }
  if (parts.length === 1) {
    return null;
  }
  if (parts.length === 2) {
    return "/garages";
  }
  if (parts[2] === "vehicles" && parts.length >= 5) {
    return `/garages/${parts[1]}/vehicles/${parts[3]}`;
  }
  return `/garages/${parts[1]}`;
}

export function HeaderBack() {
  const pathname = usePathname();
  const href = parentPath(pathname);

  if (!href) {
    return null;
  }

  return (
    <Link
      href={href}
      aria-label="Kembali"
      className="text-muted-foreground hover:text-foreground hover:bg-accent focus-visible:ring-ring inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-1.5 text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none sm:px-2"
    >
      <ArrowLeft className="size-4" aria-hidden />
      <span className="hidden sm:inline">Kembali</span>
    </Link>
  );
}
