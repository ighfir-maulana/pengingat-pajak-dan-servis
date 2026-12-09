import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { VehicleForm } from "@/components/vehicles/vehicle-form";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Tambah kendaraan · GarasiKita" };

export default async function NewVehiclePage({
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

  // RLS menyembunyikan garasi yang bukan milik pengguna.
  const { data: garage, error: garageError } = await supabase
    .from("garages")
    .select("id")
    .eq("id", id)
    .maybeSingle();

  if (garageError) {
    throw new Error("gagal memuat garasi");
  }

  if (!garage) {
    redirect("/unauthorized");
  }

  return (
    <div className="max-w-md space-y-5">
      <div className="space-y-1">
        <p
          className="text-xs font-bold uppercase tracking-wider"
          style={{ color: "var(--ink-warm)" }}
        >
          Tambah Kendaraan
        </p>
        <h2 className="text-xl font-bold text-slate-900">Tambah kendaraan</h2>
        <p className="text-sm text-slate-600">
          Tanggal ini dipakai untuk menghitung pengingat pajak dan STNK.
        </p>
      </div>
      <VehicleForm garageId={garage.id} />
    </div>
  );
}
