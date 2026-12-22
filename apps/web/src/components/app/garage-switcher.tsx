"use client";

import { Check, ChevronDown, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { CreateGarageDialog } from "@/components/garages/create-garage-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface GarageOption {
  id: string;
  name: string;
}

// Pemilih garasi di header (DESIGN.md bagian 6.1). Garasi aktif ditentukan dari
// segmen id di URL, lalu dapat berpindah atau membuat garasi baru.
export function GarageSwitcher({ garages }: { garages: GarageOption[] }) {
  const pathname = usePathname();
  const [createOpen, setCreateOpen] = useState(false);

  const activeId = pathname.match(/^\/garages\/([^/]+)/)?.[1];
  const active = garages.find((garage) => garage.id === activeId);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="text-on-dark hover:bg-navy-2 min-w-0 gap-1 px-2 text-sm font-semibold hover:text-white"
          >
            <span className="max-w-24 truncate">
              {active?.name ?? "Garasi"}
            </span>
            <ChevronDown className="text-on-dark size-4 shrink-0" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
            Pilih garasi
          </DropdownMenuLabel>
          {garages.length === 0 ? (
            <DropdownMenuItem disabled>Belum ada garasi</DropdownMenuItem>
          ) : (
            garages.map((garage) => (
              <DropdownMenuItem key={garage.id} asChild>
                <Link href={`/garages/${garage.id}`}>
                  <span className="truncate">{garage.name}</span>
                  {garage.id === activeId ? (
                    <Check className="ml-auto size-4" />
                  ) : null}
                </Link>
              </DropdownMenuItem>
            ))
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setCreateOpen(true)}>
            <Plus className="size-4" />
            Buat garasi baru
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <CreateGarageDialog open={createOpen} onOpenChange={setCreateOpen} />
    </>
  );
}
