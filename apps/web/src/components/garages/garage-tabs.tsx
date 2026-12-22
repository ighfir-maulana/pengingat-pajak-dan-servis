"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

// Tautan kontekstual "Kendaraan · Anggota" (DESIGN.md bagian 6.1).
export function GarageTabs({ garageId }: { garageId: string }) {
  const pathname = usePathname();
  const base = `/garages/${garageId}`;
  const membersHref = `${base}/members`;
  const isMembers =
    pathname === membersHref || pathname.startsWith(`${membersHref}/`);

  const tabs = [
    { href: base, label: "Kendaraan", active: !isMembers },
    { href: membersHref, label: "Anggota", active: isMembers },
  ];

  return (
    <nav className="flex gap-4 border-b" aria-label="Bagian garasi">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.active ? "page" : undefined}
          className={cn(
            "-mb-px inline-flex min-h-11 items-center border-b-2 px-1 text-sm transition-colors",
            tab.active
              ? "border-foreground text-foreground font-medium"
              : "text-muted-foreground hover:text-foreground border-transparent",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
