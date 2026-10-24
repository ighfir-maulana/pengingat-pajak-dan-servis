import {
  daysUntil,
  formatPlate,
  todayJakarta,
  type DueKind,
} from "@garage/shared";
import { Car } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { EmptyState } from "@/components/app/empty-state";
import { WaStatusBanner } from "@/components/app/wa-status-banner";
import { Button } from "@/components/ui/button";
import { VehicleCard } from "@/components/vehicles/vehicle-card";
import { decrypt } from "@/lib/crypto";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dasbor garasi · Garasi Keluarga" };

export default async function GarageDashboardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [
    { data: profile, error: profileError },
    { data: vehicleRows, error: vehicleError },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("wa_verified_at")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("vehicles")
      .select("id, kind, label, plat_enc, tax_1y_due, stnk_5y_due, active")
      .eq("garage_id", id)
      .order("created_at", { ascending: true }),
  ]);

  if (profileError || vehicleError) {
    throw new Error("gagal memuat kendaraan");
  }

  const waVerified = profile?.wa_verified_at != null;
  const today = todayJakarta();

  // Dekripsi hanya di server; yang dikirim ke kartu adalah plat terformat.
  const vehicles = (vehicleRows ?? [])
    .map((row) => {
      const dues: Array<{ kind: DueKind; due: string }> = [
        { kind: "tax_1y", due: row.tax_1y_due },
      ];
      if (row.stnk_5y_due) {
        dues.push({ kind: "stnk_5y", due: row.stnk_5y_due });
      }
      const nearest = dues.reduce((min, item) =>
        item.due < min.due ? item : min,
      );

      const days = daysUntil(nearest.due, today);
      let plate = "—";
      try {
        plate = formatPlate(decrypt(row.plat_enc, "vehicles.plat"));
      } catch {
        // Jangan gagalkan seluruh dasbor hanya karena satu baris rusak.
      }

      return {
        id: row.id,
        kind: (row.kind === "motor" ? "motor" : "mobil") as "motor" | "mobil",
        label: row.label,
        plate,
        dueKind: nearest.kind,
        dueDate: nearest.due,
        days,
        active: row.active,
      };
    })
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  return (
    <div className="space-y-6">
      {waVerified ? null : <WaStatusBanner />}

      {vehicles.length === 0 ? (
        <EmptyState
          icon={Car}
          title="Belum ada kendaraan"
          description="Tambahkan kendaraan pertama untuk mulai diingatkan."
          action={
            <Button asChild>
              <Link href={`/garages/${id}/vehicles/new`}>
                Tambah kendaraan
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-end">
            <Button asChild size="sm">
              <Link href={`/garages/${id}/vehicles/new`}>
                Tambah kendaraan
              </Link>
            </Button>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {vehicles.map((vehicle) => (
              <VehicleCard
                key={vehicle.id}
                garageId={id}
                vehicle={vehicle}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
