import { formatDateId, type DueKind } from "@garage/shared";
import { Bike, Car } from "lucide-react";
import Link from "next/link";

import { StatusBadge } from "@/components/vehicles/status-badge";

export interface VehicleCardData {
  id: string;
  kind: "motor" | "mobil";
  label: string;
  /** Plat yang sudah didekripsi dan diformat di server. */
  plate: string;
  dueKind: DueKind;
  dueDate: string;
  days: number;
  active: boolean;
}

const KIND_LABEL: Record<DueKind, string> = {
  tax_1y: "Pajak tahunan",
  stnk_5y: "STNK 5 tahunan",
};

// Kartu kendaraan sesuai DESIGN.md bagian 6.2; seluruh kartu dapat diklik.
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
      className="bg-card hover:bg-accent/50 focus-visible:ring-ring/50 block rounded-lg border p-4 transition-colors focus-visible:ring-[3px] focus-visible:outline-none sm:p-5"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-full"
        >
          <Icon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{vehicle.label}</p>
          <p className="text-muted-foreground font-mono text-xs">
            {vehicle.plate}
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm">
          <span className="text-muted-foreground">
            {KIND_LABEL[vehicle.dueKind]} ·{" "}
          </span>
          {formatDateId(vehicle.dueDate)}
        </p>
        <StatusBadge days={vehicle.days} inactive={!vehicle.active} />
      </div>
    </Link>
  );
}
