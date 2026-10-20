"use server";

import { normalizePlate } from "@garage/shared";

import { blindIndex, encrypt } from "@/lib/crypto";
import { createClient } from "@/lib/supabase/server";
import { vehicleFormSchema, type VehicleFormInput } from "@/lib/validators/vehicle";

export type CreateVehicleResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

// Data sensitif dienkripsi dengan AAD nama kolom; plat juga diberi blind index
// untuk mendeteksi duplikat tanpa mendekripsi (ARCHITECTURE §7).
export async function createVehicle(
  input: VehicleFormInput & { garageId: string },
): Promise<CreateVehicleResult> {
  const parsed = vehicleFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data tidak valid.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };
  }

  const normalized = normalizePlate(parsed.data.plat);
  if (!normalized) {
    return { ok: false, error: "Plat tidak valid." };
  }

  const ownerName = parsed.data.ownerName.trim();

  const { data, error } = await supabase
    .from("vehicles")
    .insert({
      garage_id: input.garageId,
      kind: parsed.data.kind,
      label: parsed.data.label,
      plat_enc: encrypt(normalized, "vehicles.plat"),
      plat_hash: blindIndex(normalized, "plat"),
      owner_name_enc: ownerName
        ? encrypt(ownerName, "vehicles.owner_name")
        : null,
      tax_1y_due: parsed.data.taxDue,
      stnk_5y_due: parsed.data.stnkDue || null,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "Plat ini sudah terdaftar di garasi ini." };
    }
    if (error.code === "42501") {
      return { ok: false, error: "Kamu bukan anggota garasi ini." };
    }
    return { ok: false, error: "Gagal menyimpan kendaraan. Coba lagi." };
  }

  if (!data) {
    return { ok: false, error: "Gagal menyimpan kendaraan. Coba lagi." };
  }

  return { ok: true, id: data.id };
}
