"use client";

import { House, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/garages", label: "Garasi", Icon: House },
  { href: "/settings", label: "Pengaturan", Icon: Settings },
] as const;

// Di mobile disembunyikan: logo menuju Garasi, Pengaturan ada di menu akun.
export function AppNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Navigasi utama" className="hidden items-center gap-1 md:flex">
      {LINKS.map(({ href, label, Icon }) => {
        const active =
          pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex items-center min-h-11 gap-1.5 rounded-full px-4 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none",
              active
                ? "bg-brand text-brand-foreground font-extrabold"
                : "text-on-dark hover:bg-navy-2 hover:text-white",
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
