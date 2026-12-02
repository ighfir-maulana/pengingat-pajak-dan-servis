"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/garages", label: "Garasi" },
  { href: "/settings", label: "Pengaturan" },
] as const;

export function AppNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi utama"
      className="hidden items-center gap-1 md:flex"
    >
      {LINKS.map((link) => {
        const active =
          pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-full px-3 py-1.5 text-sm transition-colors",
              active
                ? "bg-[#006c4a]/10 font-semibold text-[#006c4a]"
                : "text-muted-foreground hover:text-foreground hover:bg-accent",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
