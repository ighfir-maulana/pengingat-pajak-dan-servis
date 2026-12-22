import { formatDateId } from "@garage/shared";
import { Wrench } from "lucide-react";
import Link from "next/link";

import { StatusBadge } from "@/components/vehicles/status-badge";

export interface ServiceUpcomingItem {
  id: string;
  name: string;
  vehicleId: string;
  vehicleLabel: string;
  nextDue: string;
  days: number;
}

// Servis rutin terdekat di dasbor. Tidak ikut hitungan Terlambat/Mendesak/Aman
// dan kartu fokus, yang khusus pajak dan STNK.
export function ServiceUpcoming({
  garageId,
  items,
}: {
  garageId: string;
  items: readonly ServiceUpcomingItem[];
}) {
  return (
    <section className="bg-card shadow-elev-1 rounded-2xl border p-4 sm:p-6">
      <h2 className="headline-sm flex items-center gap-2">
        <Wrench className="size-4" aria-hidden />
        Servis rutin
      </h2>
      {items.length === 0 ? (
        <p className="body-sm text-muted-foreground mt-2">
          Belum ada. Tambahkan dari halaman kendaraan, misalnya ganti oli.
        </p>
      ) : (
        <ul className="mt-2 divide-y">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={`/garages/${garageId}/vehicles/${item.vehicleId}`}
                className="hover:bg-muted/60 -mx-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg px-2 py-2.5"
              >
                <span className="min-w-0 flex-[1_1_9rem]">
                  <span className="block truncate text-sm font-bold">
                    {item.name}
                  </span>
                  <span className="text-muted-foreground block text-sm">
                    {item.vehicleLabel} · {formatDateId(item.nextDue)}
                  </span>
                </span>
                <StatusBadge days={item.days} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
