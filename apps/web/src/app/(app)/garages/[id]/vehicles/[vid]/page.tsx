import { daysUntil, formatDateId, formatPlate, todayJakarta } from "@garage/shared";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { DueRow } from "@/components/vehicles/due-row";
import { VehicleActionsMenu } from "@/components/vehicles/vehicle-actions-menu";
import { decrypt } from "@/lib/crypto";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Detail kendaraan · Garasi Keluarga",
};

export default async function VehicleDetailPage({
  params,
}: {
  params: Promise<{ id: string; vid: string }>;
}) {
  const { id, vid } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [
    { data: vehicle, error: vehicleError },
    { data: events, error: eventsError },
    { data: membership, error: membershipError },
  ] = await Promise.all([
    supabase
      .from("vehicles")
      .select("id, kind, label, plat_enc, tax_1y_due, stnk_5y_due, active")
      .eq("id", vid)
      .eq("garage_id", id)
      .maybeSingle(),
    supabase
      .from("tax_events")
      .select("id, kind, old_due, new_due, source, created_at")
      .eq("vehicle_id", vid)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("garage_members")
      .select("role")
      .eq("garage_id", id)
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  if (vehicleError || eventsError || membershipError) {
    throw new Error("gagal memuat kendaraan");
  }

  if (!vehicle) {
    notFound();
  }

  const isOwner = membership?.role === "owner";
  const inactive = !vehicle.active;

  let plate = "—";
  try {
    plate = formatPlate(decrypt(vehicle.plat_enc, "vehicles.plat"));
  } catch {
    // Biarkan "—" bila baris rusak; halaman tetap dapat dibuka.
  }

  const today = todayJakarta();
  const taxDays = daysUntil(vehicle.tax_1y_due, today);
  const stnkDays = vehicle.stnk_5y_due
    ? daysUntil(vehicle.stnk_5y_due, today)
    : null;

  const history = events ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold tracking-tight">
              {vehicle.label}
            </h2>
            <Badge variant="secondary">
              {vehicle.kind === "motor" ? "Motor" : "Mobil"}
            </Badge>
            {inactive ? (
              <Badge
                variant="outline"
                className="bg-muted text-muted-foreground border-transparent"
              >
                Nonaktif
              </Badge>
            ) : null}
          </div>
          <p className="text-muted-foreground font-mono text-sm">{plate}</p>
        </div>

        <VehicleActionsMenu
          garageId={id}
          vehicleId={vid}
          label={vehicle.label}
          active={vehicle.active}
          isOwner={isOwner}
        />
      </div>

      <section className="space-y-1">
        <h3 className="text-sm font-semibold">Jatuh tempo</h3>
        <div className="divide-y rounded-lg border px-4">
          <DueRow
            garageId={id}
            vehicleId={vid}
            kind="tax_1y"
            due={vehicle.tax_1y_due}
            days={taxDays}
            inactive={inactive}
          />
          {vehicle.stnk_5y_due && stnkDays !== null ? (
            <DueRow
              garageId={id}
              vehicleId={vid}
              kind="stnk_5y"
              due={vehicle.stnk_5y_due}
              days={stnkDays}
              shiftsTax={vehicle.stnk_5y_due === vehicle.tax_1y_due}
              inactive={inactive}
            />
          ) : null}
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Riwayat</h3>
        {history.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Belum ada riwayat perubahan.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {history.map((event) => (
              <li key={event.id} className="text-sm">
                <span className="text-muted-foreground">
                  {formatDateId(event.created_at)} ·{" "}
                </span>
                {event.kind === "tax_1y" ? "Pajak tahunan" : "STNK 5 tahunan"}
                : {formatDateId(event.old_due)} → {formatDateId(event.new_due)}
                <span className="text-muted-foreground">
                  {" "}
                  · {event.source === "web" ? "Web" : "WhatsApp"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
