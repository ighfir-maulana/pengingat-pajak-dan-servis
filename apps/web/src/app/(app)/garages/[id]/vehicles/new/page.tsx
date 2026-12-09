import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { PageHeader } from "@/components/app/page-header";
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
      <PageHeader
        as="h2"
        title="Tambah kendaraan"
        description="Tanggal jatuh tempo dipakai untuk menghitung pengingat."
      />
      <VehicleForm garageId={garage.id} />
    </div>
  );
}
