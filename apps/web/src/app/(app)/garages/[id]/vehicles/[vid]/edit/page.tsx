import { formatPlate } from "@garage/shared";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { BackLink } from "@/components/app/back-link";
import { PageHeader } from "@/components/app/page-header";
import { VehicleForm } from "@/components/vehicles/vehicle-form";
import { decrypt } from "@/lib/crypto";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Ubah kendaraan · GarasiKita",
};

export default async function EditVehiclePage({
  params,
}: {
  params: Promise<{ id: string; vid: string }>;
}) {
  const { id, vid } = await params;
  const supabase = await createClient();
  // Dijalankan bersamaan agar halaman cepat terbuka; RLS tetap membatasi baris.
  const [
    {
      data: { user },
    },
    { data: vehicle, error: vehicleError },
  ] = await Promise.all([
    supabase.auth.getUser(),
    supabase
      .from("vehicles")
      .select(
        "id, kind, label, plat_enc, owner_name_enc, tax_1y_due, stnk_5y_due",
      )
      .eq("id", vid)
      .eq("garage_id", id)
      .maybeSingle(),
  ]);

  if (!user) {
    redirect("/login");
  }

  if (vehicleError) {
    throw new Error("gagal memuat kendaraan");
  }

  if (!vehicle) {
    notFound();
  }

  let plat = "";
  let ownerName = "";
  try {
    plat = formatPlate(decrypt(vehicle.plat_enc, "vehicles.plat"));
  } catch {
    // Biarkan kosong bila baris rusak.
  }
  if (vehicle.owner_name_enc) {
    try {
      ownerName = decrypt(vehicle.owner_name_enc, "vehicles.owner_name");
    } catch {
      // Biarkan kosong bila baris rusak.
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-3">
      <BackLink
        href={`/garages/${id}/vehicles/${vid}`}
        label={vehicle.label}
      />
      <PageHeader
        as="h2"
        title="Ubah kendaraan"
        description="Perubahan tanggal jatuh tempo tercatat di riwayat."
      />
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_20rem]">
        <div className="bg-card shadow-elev-1 rounded-[1.25rem] border p-5 sm:p-6">
      <VehicleForm
        garageId={id}
        vehicleId={vid}
        defaultValues={{
          kind: vehicle.kind === "motor" ? "motor" : "mobil",
          label: vehicle.label,
          plat,
          ownerName,
          taxDue: vehicle.tax_1y_due,
          stnkDue: vehicle.stnk_5y_due ?? "",
        }}
      />
        </div>
        <aside className="dotted-dark rounded-[1.25rem] p-5 text-white lg:sticky lg:top-20">
          <h3 className="text-base font-extrabold">Salah isi tanggal?</h3>
          <p className="text-on-dark mt-2 text-sm leading-relaxed">
            Ubah tanggalnya di sini; pengingat dihitung ulang dari tanggal baru.
            Kalau salah menandai sudah dibayar, gunakan Urungkan di Riwayat
            pada halaman detail kendaraan.
          </p>
        </aside>
      </div>
    </div>
  );
}
