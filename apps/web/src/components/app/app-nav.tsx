"use client";

import { House, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/garages", label: "Garasi", Icon: House },
  { href: "/settings", label: "Pengaturan", Icon: Settings },
] as const;

export function AppNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Navigasi utama" className="flex items-center gap-1">
      {LINKS.map(({ href, label, Icon }) => {
        const active =
          pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            aria-label={label}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2 py-1.5 text-sm transition-colors md:px-3",
              active
                ? "bg-brand text-brand-foreground font-extrabold"
                : "text-on-dark hover:bg-navy-2 hover:text-white",
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            <span className="hidden md:inline">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
