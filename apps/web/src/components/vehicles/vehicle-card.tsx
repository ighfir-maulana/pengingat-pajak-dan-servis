import { statusFor } from "@garage/shared";
import { Bike, Car } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { PlateBadge } from "@/components/vehicles/plate-badge";

export interface VehicleCardData {
  id: string;
  kind: "motor" | "mobil";
  label: string;
  /** Plat yang sudah didekripsi dan diformat di server. */
  plate: string;
  stnkDue: string | null;
  taxDue: string;
  taxDays: number;
  stnkDays: number | null;
  active: boolean;
  /** Aksen urgensi jatuh tempo terdekat (DESIGN.md 5.4). */
  accent: "mendesak" | "terlambat" | null;
}

const TAX_WINDOW = 365;
const STNK_WINDOW = 1825;

function daysCopy(days: number): string {
  if (days < 0) {
    return `telat ${Math.abs(days)} hari`;
  }
  if (days === 0) {
    return "hari ini";
  }
  return `${days} hari`;
}

// Baris progres (DESIGN.md 5.4): teks selalu ada; bar hanya pelengkap visual.
function ProgressRow({
  label,
  days,
  window,
  inactive,
}: {
  label: string;
  days: number | null;
  window: number;
  inactive: boolean;
}) {
  if (days === null) {
    return (
      <div className="mt-2">
        <div className="text-muted-foreground flex justify-between text-xs font-semibold">
          <span>{label}</span>
          <span>Belum diisi</span>
        </div>
        <div className="bg-border mt-1 h-1.5 rounded-full" />
      </div>
    );
  }

  const status = inactive ? "aman" : statusFor(days);
  const fill = Math.round(
    Math.min(1, Math.max(0, 1 - days / window)) * 100,
  );

  return (
    <div className="mt-2">
      <div className="text-muted-foreground flex justify-between text-xs font-semibold">
        <span>{label}</span>
        <span className="tabular-nums">
          {inactive ? "Nonaktif" : daysCopy(days)}
        </span>
      </div>
      <div
        className="bg-border mt-1 h-1.5 overflow-hidden rounded-full"
        aria-hidden
      >
        <div
          className={cn(
            "h-full rounded-full",
            status === "terlambat"
              ? "bg-destructive"
              : status === "mendesak"
                ? "bg-brand"
                : "bg-primary",
          )}
          style={{ width: `${status === "terlambat" ? 100 : fill}%` }}
        />
      </div>
    </div>
  );
}

// Kartu kendaraan untuk strip geser (DESIGN.md bagian 5.4); seluruh kartu
// adalah satu tautan.
export function VehicleCard({
  garageId,
  vehicle,
}: {
  garageId: string;
  vehicle: VehicleCardData;
}) {
  const Icon = vehicle.kind === "motor" ? Bike : Car;

  return (
    <Link
      href={`/garages/${garageId}/vehicles/${vehicle.id}`}
      className="bg-card shadow-elev-1 focus-visible:ring-ring focus-visible:ring-offset-background hover:border-primary/30 block min-w-56 flex-1 snap-start rounded-[1.125rem] border p-3.5 transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-1.5 font-extrabold">
          <Icon className="text-muted-foreground size-4 shrink-0" aria-hidden />
          <span className="truncate">{vehicle.label}</span>
          <span className="sr-only">
            {vehicle.kind === "motor" ? "Motor" : "Mobil"}
          </span>
        </span>
        <PlateBadge
          plate={vehicle.plate}
          className="shrink-0 px-2 py-0.5 text-[0.6875rem] [&_.label-plate]:text-[0.6875rem] [&_.label-plate]:tracking-wider"
        />
      </div>
      <ProgressRow
        label="Pajak tahunan"
        days={vehicle.taxDays}
        window={TAX_WINDOW}
        inactive={!vehicle.active}
      />
      <ProgressRow
        label="STNK 5 tahunan"
        days={vehicle.stnkDays}
        window={STNK_WINDOW}
        inactive={!vehicle.active}
      />
    </Link>
  );
}
