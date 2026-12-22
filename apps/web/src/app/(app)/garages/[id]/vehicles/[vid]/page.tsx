import {
  computeUpcomingReminders,
  daysUntil,
  formatDateId,
  formatPlate,
  todayJakarta,
  type ReminderDue,
} from "@garage/shared";
import { Bike, Car, Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { BackLink } from "@/components/app/back-link";
import { PendingIcon } from "@/components/app/pending-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DueRow } from "@/components/vehicles/due-row";
import { PlateBadge } from "@/components/vehicles/plate-badge";
import {
  ServiceSection,
  type ServiceItemView,
} from "@/components/vehicles/service-section";
import { UndoPaidButton } from "@/components/vehicles/undo-paid-button";
import { VehicleActionsMenu } from "@/components/vehicles/vehicle-actions-menu";
import { decrypt } from "@/lib/crypto";
import { UNREADABLE_PLATE } from "@/lib/plate";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Detail kendaraan · GarasiKita",
};

const KIND_LABEL: Record<string, string> = {
  tax_1y: "Pajak tahunan",
  stnk_5y: "STNK 5 tahunan",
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
    { data: serviceRows, error: serviceError },
  ] = await Promise.all([
    supabase
      .from("vehicles")
      .select("id, kind, label, plat_enc, tax_1y_due, stnk_5y_due, active")
      .eq("id", vid)
      .eq("garage_id", id)
      .maybeSingle(),
    supabase
      .from("tax_events")
      .select("id, kind, old_due, new_due, source, created_at, undone_at")
      .eq("vehicle_id", vid)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("garage_members")
      .select("role")
      .eq("garage_id", id)
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("service_items")
      .select(
        "id, name, interval_months, last_done, next_due, service_logs(id, old_next_due, created_at, undone_at)",
      )
      .eq("vehicle_id", vid)
      .order("next_due", { ascending: true }),
  ]);

  if (vehicleError || eventsError || membershipError || serviceError) {
    throw new Error("gagal memuat kendaraan");
  }

  if (!vehicle) {
    notFound();
  }

  const isOwner = membership?.role === "owner";
  const inactive = !vehicle.active;

  let plate = UNREADABLE_PLATE;
  try {
    plate = formatPlate(decrypt(vehicle.plat_enc, "vehicles.plat"));
  } catch {
    // Biarkan penanda bila baris rusak; halaman tetap dapat dibuka.
  }

  const today = todayJakarta();
  const taxDays = daysUntil(vehicle.tax_1y_due, today);
  const stnkDays = vehicle.stnk_5y_due
    ? daysUntil(vehicle.stnk_5y_due, today)
    : null;

  // Pengingat berikutnya memakai offset yang sama dengan worker.
  const vehicleDues: ReminderDue[] = [
    { vehicle_id: vid, kind: "tax_1y", due_date: vehicle.tax_1y_due },
  ];
  if (vehicle.stnk_5y_due) {
    vehicleDues.push({
      vehicle_id: vid,
      kind: "stnk_5y",
      due_date: vehicle.stnk_5y_due,
    });
  }
  const [nextReminder] = computeUpcomingReminders(vehicleDues, today, 1);

  const serviceItems: ServiceItemView[] = (serviceRows ?? []).map((row) => {
    const latestLog = [...(row.service_logs ?? [])]
      .filter((log) => !log.undone_at)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
    return {
      id: row.id,
      name: row.name,
      intervalMonths: row.interval_months,
      lastDone: row.last_done,
      nextDue: row.next_due,
      days: daysUntil(row.next_due, today),
      undoLogId: latestLog?.id ?? null,
      undoRestoreDue: latestLog?.old_next_due ?? null,
    };
  });

  const history = events ?? [];
  const undoableId = history.find((event) => !event.undone_at)?.id ?? null;
  const kindLabel = vehicle.kind === "motor" ? "Motor" : "Mobil";
  const KindIcon = vehicle.kind === "motor" ? Bike : Car;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="-my-1 w-full">
          <BackLink href={`/garages/${id}`} label="Semua kendaraan" />
        </div>
        <div className="min-w-0 flex-[1_1_10rem] space-y-2">
          <PlateBadge plate={plate} stnkDue={vehicle.stnk_5y_due} />
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="headline-md text-primary">{vehicle.label}</h2>
            <span className="text-muted-foreground flex items-center gap-1 text-sm">
              <KindIcon className="size-4" aria-hidden />
              {kindLabel}
            </span>
            {inactive ? (
              <Badge
                variant="outline"
                className="bg-status-nonaktif text-status-nonaktif-foreground border-status-nonaktif-border label-md"
              >
                Nonaktif
              </Badge>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Button asChild variant="outline" size="sm" className="min-w-11 shrink-0">
            <Link href={`/garages/${id}/vehicles/${vid}/edit`}>
              <PendingIcon>
                <Pencil className="size-4" aria-hidden />
              </PendingIcon>
              <span className="hidden sm:inline">Ubah</span>
              <span className="sr-only sm:hidden">Ubah kendaraan</span>
            </Link>
          </Button>
          <VehicleActionsMenu
            garageId={id}
            vehicleId={vid}
            label={vehicle.label}
            active={vehicle.active}
            isOwner={isOwner}
          />
        </div>
      </header>

      {plate === UNREADABLE_PLATE ? (
        <p
          role="alert"
          className="bg-cream border-cream-line text-ink-warm rounded-lg border p-4 text-sm"
        >
          Plat kendaraan ini tidak bisa dibaca, jadi pengingatnya tidak
          dikirim. Tekan Ubah, lalu isi ulang platnya.
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
        <section className="bg-card shadow-elev-1 rounded-2xl border p-4 sm:p-6 lg:col-span-7">
          <h3 className="headline-sm">Jatuh tempo</h3>
          <div className="mt-1 divide-y">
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
                taxDue={vehicle.tax_1y_due}
                inactive={inactive}
              />
            ) : (
              <div className="py-4">
                <p className="body-md font-semibold">STNK 5 tahunan</p>
                <p className="body-sm text-muted-foreground mt-0.5">
                  Belum diisi.
                </p>
              </div>
            )}
          </div>

          <p className="body-sm text-muted-foreground mt-1 border-t pt-3">
            {inactive
              ? "Kendaraan nonaktif, pengingat dijeda."
              : nextReminder
                ? `Pengingat berikutnya: ${formatDateId(nextReminder.remind_on)} (H-${nextReminder.offset_days}).`
                : "Tidak ada pengingat berikutnya."}
          </p>
        </section>

        <section className="bg-card shadow-elev-1 rounded-2xl border p-4 sm:p-6 lg:col-span-5">
          <h3 className="headline-sm">Riwayat</h3>
          {history.length === 0 ? (
            <p className="body-sm text-muted-foreground mt-2">
              Belum ada riwayat perubahan.
            </p>
          ) : (
            <ul className="mt-1 divide-y">
              {history.map((event) => (
                <li key={event.id} className="py-2.5">
                  <p
                    className={
                      event.undone_at
                        ? "body-md text-muted-foreground font-semibold line-through"
                        : "body-md font-semibold"
                    }
                  >
                    {KIND_LABEL[event.kind]}
                    {event.undone_at ? (
                      <span className="ml-2 text-xs font-bold no-underline">
                        Dibatalkan
                      </span>
                    ) : null}
                  </p>
                  <p className="body-sm text-muted-foreground">
                    {event.old_due
                      ? formatDateId(event.old_due)
                      : "Belum ada tanggal"}{" "}
                    → {formatDateId(event.new_due)}
                  </p>
                  <p className="body-sm text-muted-foreground">
                    {formatDateId(event.created_at)} ·{" "}
                    {event.source === "web" ? "Web" : "WhatsApp"}
                  </p>
                  {event.id === undoableId && event.old_due ? (
                    <div className="mt-2">
                      <UndoPaidButton
                        eventId={event.id}
                        restoreLabel={formatDateId(event.old_due)}
                      />
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <ServiceSection
        vehicleId={vid}
        vehicleKind={vehicle.kind === "motor" ? "motor" : "mobil"}
        items={serviceItems}
        inactive={inactive}
      />
    </div>
  );
}
