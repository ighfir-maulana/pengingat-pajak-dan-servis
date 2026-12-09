import { CheckCircle2 } from "lucide-react";

import { badgeVariants } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface AttentionCounts {
  terlambat: number;
  mendesak: number;
  segera: number;
}

const CHIPS = [
  {
    key: "terlambat",
    label: "Terlambat",
    className:
      "bg-status-terlambat text-status-terlambat-foreground border-status-terlambat-border",
  },
  {
    key: "mendesak",
    label: "Mendesak",
    className:
      "bg-status-mendesak text-status-mendesak-foreground border-status-mendesak-border",
  },
  {
    key: "segera",
    label: "Segera",
    className:
      "bg-status-segera text-status-segera-foreground border-status-segera-border",
  },
] as const;

// Ringkasan di atas daftar kendaraan (DESIGN.md bagian 5.8). Menghitung item
// jatuh tempo, bukan kendaraan; bila tidak ada yang perlu perhatian tampil chip
// hijau "Semua aman".
export function AttentionSummary({ counts }: { counts: AttentionCounts }) {
  const total = counts.terlambat + counts.mendesak + counts.segera;

  if (total === 0) {
    return (
      <p
        className={cn(
          badgeVariants({ variant: "outline" }),
          "bg-status-aman text-status-aman-foreground border-status-aman-border label-md gap-1.5 px-3 py-1",
        )}
      >
        <CheckCircle2 className="size-3.5" aria-hidden />
        Semua aman
      </p>
    );
  }

  return (
    <ul aria-label="Ringkasan jatuh tempo" className="flex flex-wrap gap-2">
      {CHIPS.filter((chip) => counts[chip.key] > 0).map((chip) => (
        <li
          key={chip.key}
          className={cn(
            badgeVariants({ variant: "outline" }),
            "label-md px-3 py-1",
            chip.className,
          )}
        >
          {counts[chip.key]} {chip.label}
        </li>
      ))}
    </ul>
  );
}
