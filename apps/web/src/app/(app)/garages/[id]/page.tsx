import {
  computeUpcomingReminders,
  daysUntil,
  formatPlate,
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
import { AttentionSummary } from "@/components/vehicles/attention-summary";
import {
  ReminderSchedule,
  type ReminderScheduleItem,
} from "@/components/vehicles/reminder-schedule";
import {
  VehicleCard,
  type VehicleCardData,
} from "@/components/vehicles/vehicle-card";
import { decrypt } from "@/lib/crypto";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dasbor garasi Â· GarasiKita" };

const EMERALD = '#006c4a';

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
      .select("wa_verified_at")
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

  const current = members.find((member) => member.user_id === user.id);
  if (!current) {
    redirect("/unauthorized");
  }

  const waVerified = profile?.wa_verified_at != null;
  const today = todayJakarta();
  const counts = { terlambat: 0, mendesak: 0, segera: 0 };
  const dues: ReminderDue[] = [];

  // Dekripsi hanya di server; yang dikirim ke kartu adalah plat terformat.
  const vehicles = (vehicleRows ?? [])
    .map((row) => {
      const taxDays = daysUntil(row.tax_1y_due, today);
      const stnkDays = row.stnk_5y_due
        ? daysUntil(row.stnk_5y_due, today)
        : null;

      let plate = "â€”";
      try {
        plate = formatPlate(decrypt(row.plat_enc, "vehicles.plat"));
      } catch {
        // Jangan gagalkan seluruh dasbor hanya karena satu baris rusak.
      }

      if (row.active) {
        for (const days of [taxDays, stnkDays]) {
          if (days === null) {
            continue;
          }
          const status = statusFor(days);
          if (
            status === "terlambat" ||
            status === "mendesak" ||
            status === "segera"
          ) {
            counts[status] += 1;
          }
        }

        dues.push({
          vehicle_id: row.id,
          kind: "tax_1y",
          due_date: row.tax_1y_due,
        });
        if (row.stnk_5y_due) {
          dues.push({
            vehicle_id: row.id,
            kind: "stnk_5y",
            due_date: row.stnk_5y_due,
          });
        }
      }

      const nearestDue =
        row.stnk_5y_due && row.stnk_5y_due < row.tax_1y_due
          ? row.stnk_5y_due
          : row.tax_1y_due;
      const nearestStatus = statusFor(daysUntil(nearestDue, today));

      const vehicle: VehicleCardData & { nearestDue: string } = {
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
      };

      return vehicle;
    })
    .sort(
      (a, b) =>
        a.nearestDue.localeCompare(b.nearestDue) ||
        a.label.localeCompare(b.label),
    );

  const plateById = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle.plate]));
  const schedule: ReminderScheduleItem[] = computeUpcomingReminders(
    dues,
    today,
    8,
  ).map((reminder) => ({
    id: `${reminder.vehicle_id}|${reminder.kind}|${reminder.offset_days}|${reminder.remind_on}`,
    remindOn: reminder.remind_on,
    plate: plateById.get(reminder.vehicle_id) ?? "â€”",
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
            <Button asChild className="h-11" style={{ background: EMERALD }}>
              <Link href={`/garages/${id}/vehicles/new`}>Tambah kendaraan</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {waVerified ? null : <WaStatusBanner />}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <p
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: EMERALD }}
          >
            Dasbor Garasi
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Armada Kendaraan
          </h1>
        </div>
        <AttentionSummary counts={counts} />
        <Button
          asChild
          className="hidden h-11 md:inline-flex"
          style={{ background: EMERALD }}
        >
          <Link href={`/garages/${id}/vehicles/new`}>Tambah kendaraan</Link>
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-12 lg:gap-6">
        <div className="grid gap-4 md:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
          {vehicles.map((vehicle) => (
            <VehicleCard key={vehicle.id} garageId={id} vehicle={vehicle} />
          ))}
        </div>

        <div className="space-y-4 lg:col-span-7">
          <ReminderSchedule items={schedule} />
          <MembersSummary
            garageId={id}
            members={members}
            isOwner={current.role === "owner"}
          />
        </div>
      </div>
    </div>
  );
}
