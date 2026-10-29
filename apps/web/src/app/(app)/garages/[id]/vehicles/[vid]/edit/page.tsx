import { formatPlate } from "@garage/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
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
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: vehicle, error: vehicleError } = await supabase
    .from("vehicles")
    .select("id, kind, label, plat_enc, owner_name_enc, tax_1y_due, stnk_5y_due")
    .eq("id", vid)
    .eq("garage_id", id)
    .maybeSingle();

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
    <div className="max-w-md space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="headline-md text-primary">Ubah kendaraan</h2>
        <Button asChild variant="ghost" size="sm" className="h-11">
          <Link href={`/garages/${id}/vehicles/${vid}`}>Batal</Link>
        </Button>
      </div>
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
  );
}
