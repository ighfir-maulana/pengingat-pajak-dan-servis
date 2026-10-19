"use client";

import { ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Pemilih garasi sementara (placeholder sampai T4.1 menyediakan data garasi).
export function GarageSwitcher() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-1 px-2 text-sm font-medium">
          <span className="max-w-24 truncate">Garasi</span>
          <ChevronDown className="text-muted-foreground size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
          Pilih garasi
        </DropdownMenuLabel>
        <DropdownMenuItem disabled>Belum ada garasi</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
