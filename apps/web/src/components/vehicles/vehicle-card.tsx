import { formatDateId } from "@garage/shared";
import { Bike, Car } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { PlateBadge } from "@/components/vehicles/plate-badge";
import { StatusBadge } from "@/components/vehicles/status-badge";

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
  /** Aksen kiri sesuai urgensi jatuh tempo terdekat (DESIGN.md 5.3). */
  accent: "mendesak" | "terlambat" | null;
}

const ACCENT_STYLES = {
  mendesak: "border-l-2 border-l-status-mendesak-accent",
  terlambat: "border-l-2 border-l-status-terlambat-accent",
} as const;

function DueCell({
  label,
  due,
  days,
  inactive,
}: {
  label: string;
  due: string | null;
  days: number | null;
  inactive: boolean;
}) {
  return (
    <div>
      <p className="label-md text-muted-foreground">{label}</p>
      {due !== null && days !== null ? (
        <>
          <p className="body-md font-semibold">{formatDateId(due)}</p>
          <div className="mt-1.5">
            <StatusBadge days={days} inactive={inactive} />
          </div>
        </>
      ) : (
        <p className="body-md text-muted-foreground mt-0.5">Belum diisi</p>
      )}
    </div>
  );
}

// Kartu kendaraan sesuai DESIGN.md bagian 5.3; seluruh kartu adalah satu tautan.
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
      className={cn(
        "bg-card shadow-elev-1 focus-visible:ring-ring focus-visible:ring-offset-background hover:border-[#006c4a]/40 block rounded-2xl border p-4 transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none sm:p-6",
        vehicle.accent ? ACCENT_STYLES[vehicle.accent] : null,
      )}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <PlateBadge
          plate={vehicle.plate}
          stnkDue={vehicle.stnkDue}
          className="order-1"
        />
        <p className="headline-sm order-3 w-full min-w-0 truncate sm:order-2 sm:w-auto sm:flex-1">
          {vehicle.label}
        </p>
        <span
          className="text-muted-foreground order-2 ml-auto shrink-0 sm:order-3"
          aria-hidden
        >
          <Icon className="size-5" />
        </span>
        <span className="sr-only">
          {vehicle.kind === "motor" ? "Motor" : "Mobil"}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2">
        <DueCell
          label="Pajak tahunan"
          due={vehicle.taxDue}
          days={vehicle.taxDays}
          inactive={!vehicle.active}
        />
        <DueCell
          label="STNK 5 tahunan"
          due={vehicle.stnkDue}
          days={vehicle.stnkDays}
          inactive={!vehicle.active}
        />
      </div>
    </Link>
  );
}
