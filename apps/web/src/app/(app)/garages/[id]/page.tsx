import {
  computeUpcomingReminders,
  daysUntil,
  formatPlate,
  formatShortDateId,
  statusFor,
  todayJakarta,
  type ReminderDue,
} from "@garage/shared";
import { Car } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { EmptyState } from "@/components/app/empty-state";
import { WaStatusBanner } from "@/components/app/wa-status-banner";
import { MembersSummary } from "@/components/garages/members-summary";
import { Button } from "@/components/ui/button";
import { DueList, type DueListItem } from "@/components/vehicles/due-list";
import { FocusCard, type FocusDue } from "@/components/vehicles/focus-card";
import {
  ReminderSchedule,
  type ReminderScheduleItem,
} from "@/components/vehicles/reminder-schedule";
import {
  ServiceUpcoming,
  type ServiceUpcomingItem,
} from "@/components/vehicles/service-upcoming";
import { SummaryStats } from "@/components/vehicles/summary-stats";
import {
  VehicleCard,
  type VehicleCardData,
} from "@/components/vehicles/vehicle-card";
import { decrypt } from "@/lib/crypto";
import { UNREADABLE_PLATE } from "@/lib/plate";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dasbor garasi · GarasiKita" };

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
    { data: members, error: membersError },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("wa_verified_at, display_name")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("vehicles")
      .select("id, kind, label, plat_enc, tax_1y_due, stnk_5y_due, active")
      .eq("garage_id", id)
      .order("created_at", { ascending: true }),
    supabase.rpc("garage_members_view", { p_garage_id: id }),
  ]);

  if (profileError || vehicleError || membersError || !members) {
    throw new Error("gagal memuat dasbor");
  }

  const vehicleIds = (vehicleRows ?? []).map((row) => row.id);
  const { data: serviceRows, error: serviceError } =
    vehicleIds.length > 0
      ? await supabase
          .from("service_items")
          .select("id, name, vehicle_id, next_due")
          .in("vehicle_id", vehicleIds)
          .order("next_due", { ascending: true })
      : { data: [], error: null };
  if (serviceError) {
    throw new Error("gagal memuat servis");
  }

  const current = members.find((member) => member.user_id === user.id);
  if (!current) {
    redirect("/unauthorized");
  }

  const waVerified = profile?.wa_verified_at != null;
  const firstName =
    (profile?.display_name ?? "").trim().split(/\s+/)[0] || "kamu";
  const today = todayJakarta();
  const counts = { terlambat: 0, mendesak: 0, aman: 0 };
  const dues: ReminderDue[] = [];
  const dueItems: DueListItem[] = [];

  // Dekripsi hanya di server; yang dikirim ke komponen adalah plat terformat.
  const vehicles = (vehicleRows ?? [])
    .map((row) => {
      const taxDays = daysUntil(row.tax_1y_due, today);
      const stnkDays = row.stnk_5y_due
        ? daysUntil(row.stnk_5y_due, today)
        : null;

      let plate = UNREADABLE_PLATE;
      try {
        plate = formatPlate(decrypt(row.plat_enc, "vehicles.plat"));
      } catch {
        // Jangan gagalkan seluruh dasbor hanya karena satu baris rusak.
      }

      if (row.active) {
        const entries = [
          { kind: "tax_1y" as const, due: row.tax_1y_due, days: taxDays },
          ...(row.stnk_5y_due && stnkDays !== null
            ? [{ kind: "stnk_5y" as const, due: row.stnk_5y_due, days: stnkDays }]
            : []),
        ];

        for (const entry of entries) {
          const status = statusFor(entry.days);
          if (status === "terlambat" || status === "mendesak") {
            counts[status] += 1;
          } else if (status === "aman") {
            counts.aman += 1;
          }

          dues.push({
            vehicle_id: row.id,
            kind: entry.kind,
            due_date: entry.due,
          });
          dueItems.push({
            key: `${row.id}|${entry.kind}`,
            garageId: id,
            vehicleId: row.id,
            kind: entry.kind,
            vehicleLabel: row.label,
            plate,
            due: entry.due,
            days: entry.days,
          });
        }
      }

      const nearestDue =
        row.stnk_5y_due && row.stnk_5y_due < row.tax_1y_due
          ? row.stnk_5y_due
          : row.tax_1y_due;
      const nearestStatus = statusFor(daysUntil(nearestDue, today));

      const vehicle: VehicleCardData & {
        nearestDue: string;
        taxDueRaw: string;
      } = {
        id: row.id,
        kind: row.kind === "motor" ? "motor" : "mobil",
        label: row.label,
        plate,
        stnkDue: row.stnk_5y_due,
        taxDue: row.tax_1y_due,
        taxDays,
        stnkDays,
        active: row.active,
        accent:
          row.active &&
          (nearestStatus === "mendesak" || nearestStatus === "terlambat")
            ? nearestStatus
            : null,
        nearestDue,
        taxDueRaw: row.tax_1y_due,
      };

      return vehicle;
    })
    .sort(
      (a, b) =>
        a.nearestDue.localeCompare(b.nearestDue) ||
        a.label.localeCompare(b.label),
    );

  const plateById = new Map(
    vehicles.map((vehicle) => [vehicle.id, vehicle.plate]),
  );
  const activeVehicleLabels = new Map(
    vehicles.filter((v) => v.active).map((v) => [v.id, v.label]),
  );
  const serviceUpcoming: ServiceUpcomingItem[] = (serviceRows ?? [])
    .filter((row) => activeVehicleLabels.has(row.vehicle_id))
    .slice(0, 4)
    .map((row) => ({
      id: row.id,
      name: row.name,
      vehicleId: row.vehicle_id,
      vehicleLabel: activeVehicleLabels.get(row.vehicle_id) ?? "",
      nextDue: row.next_due,
      days: daysUntil(row.next_due, today),
    }));
  const upcoming = computeUpcomingReminders(dues, today, 8);
  const schedule: ReminderScheduleItem[] = upcoming.map((reminder) => ({
    id: `${reminder.vehicle_id}|${reminder.kind}|${reminder.offset_days}|${reminder.remind_on}`,
    remindOn: reminder.remind_on,
    plate: plateById.get(reminder.vehicle_id) ?? UNREADABLE_PLATE,
    kind: reminder.kind,
    offsetDays: reminder.offset_days,
  }));

  if (vehicles.length === 0) {
    return (
      <div className="space-y-6">
        {waVerified ? null : <WaStatusBanner />}
        <EmptyState
          icon={Car}
          title="Belum ada kendaraan"
          description="Tambahkan kendaraan pertama untuk mulai diingatkan."
          action={
            <Button asChild variant="accent" className="h-11">
              <Link href={`/garages/${id}/vehicles/new`}>Tambah kendaraan</Link>
            </Button>
          }
        />
      </div>
    );
  }

  // Jatuh tempo terdekat (termasuk yang sudah lewat) untuk kartu fokus.
  const nearest = [...dueItems].sort((a, b) => a.days - b.days)[0] ?? null;
  const vehicleById = new Map(vehicles.map((v) => [v.id, v]));
  let focus: FocusDue | null = null;
  if (nearest) {
    const next = upcoming.find(
      (r) => r.vehicle_id === nearest.vehicleId && r.kind === nearest.kind,
    );
    focus = {
      vehicleId: nearest.vehicleId,
      kind: nearest.kind,
      vehicleLabel: nearest.vehicleLabel,
      plate: nearest.plate,
      due: nearest.due,
      days: nearest.days,
      taxDue: vehicleById.get(nearest.vehicleId)?.taxDueRaw ?? nearest.due,
      nextReminder: next
        ? `${formatShortDateId(next.remind_on)} (H-${next.offset_days})`
        : null,
    };
  }

  const needsAttention = counts.terlambat + counts.mendesak > 0;

  return (
    <div className="space-y-6">
      {waVerified ? null : <WaStatusBanner />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="min-w-0">
          {/* Pita gelap: sapaan dan ringkasan (DESIGN.md 6.1). */}
          <div className="dotted-dark rounded-3xl px-5 py-6 text-white">
            <h2 className="text-[1.625rem] leading-8 font-extrabold tracking-tight md:text-[2rem] md:leading-10">
              Halo, {firstName}.{" "}
              <span className="text-brand">
                {needsAttention ? "Ada yang perlu diurus." : "Semua aman."}
              </span>
            </h2>
            <SummaryStats counts={counts} />
          </div>

          <div className="mt-4">
            {focus ? <FocusCard garageId={id} due={focus} /> : null}
          </div>

          <section className="mt-6" aria-labelledby="kendaraan">
            <h2
              id="kendaraan"
              className="label-tag text-muted-foreground mb-2 flex justify-between"
            >
              <span>Per kendaraan</span>
              <span>{vehicles.length}</span>
            </h2>
            <div className="relative flex snap-x snap-mandatory gap-3 overflow-x-auto px-0.5 pb-2">
              {vehicles.map((vehicle) => (
                <VehicleCard key={vehicle.id} garageId={id} vehicle={vehicle} />
              ))}
            </div>
          </section>

          <DueList items={dueItems} />
        </div>

        <aside className="min-w-0 space-y-4 lg:pt-6">
          <Button asChild variant="accent" className="hidden h-12 w-full lg:inline-flex">
            <Link href={`/garages/${id}/vehicles/new`}>Tambah kendaraan</Link>
          </Button>
          <MembersSummary
            garageId={id}
            members={members}
            isOwner={current.role === "owner"}
          />
          <ServiceUpcoming garageId={id} items={serviceUpcoming} />
          <ReminderSchedule items={schedule} />
        </aside>
      </div>
    </div>
  );
}
