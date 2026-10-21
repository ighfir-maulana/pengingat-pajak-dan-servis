"use server";

import { normalizePlate, shiftDue } from "@garage/shared";
import type { TablesUpdate } from "@garage/shared";

import { blindIndex, encrypt } from "@/lib/crypto";
import { createClient } from "@/lib/supabase/server";
import { vehicleFormSchema, type VehicleFormInput } from "@/lib/validators/vehicle";

export type CreateVehicleResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

export type UpdateVehicleResult = { ok: true } | { ok: false; error: string };
export type MarkPaidResult = { ok: true } | { ok: false; error: string };
export type VehicleActionResult = { ok: true } | { ok: false; error: string };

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

// Mengubah kendaraan. Perubahan tanggal jatuh tempo dicatat sebagai tax_events
// bersumber "web" (TASKS.md T5.3).
export async function updateVehicle(
  input: VehicleFormInput & { garageId: string; vehicleId: string },
): Promise<UpdateVehicleResult> {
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

  const { data: existing } = await supabase
    .from("vehicles")
    .select("id, tax_1y_due, stnk_5y_due, plat_hash")
    .eq("id", input.vehicleId)
    .eq("garage_id", input.garageId)
    .maybeSingle();

  if (!existing) {
    return { ok: false, error: "Kendaraan tidak ditemukan." };
  }

  const normalized = normalizePlate(parsed.data.plat);
  if (!normalized) {
    return { ok: false, error: "Plat tidak valid." };
  }

  const ownerName = parsed.data.ownerName.trim();
  const newStnk = parsed.data.stnkDue || null;

  const payload: TablesUpdate<"vehicles"> = {
    kind: parsed.data.kind,
    label: parsed.data.label,
    owner_name_enc: ownerName
      ? encrypt(ownerName, "vehicles.owner_name")
      : null,
    tax_1y_due: parsed.data.taxDue,
    stnk_5y_due: newStnk,
    updated_at: new Date().toISOString(),
  };

  // Plat hanya dienkripsi ulang bila blind index berubah.
  if (blindIndex(normalized, "plat") !== existing.plat_hash) {
    payload.plat_enc = encrypt(normalized, "vehicles.plat");
    payload.plat_hash = blindIndex(normalized, "plat");
  }

  const { data: updated, error } = await supabase
    .from("vehicles")
    .update(payload)
    .eq("id", input.vehicleId)
    .eq("garage_id", input.garageId)
    .select("id");

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "Plat ini sudah terdaftar di garasi ini." };
    }
    return { ok: false, error: "Gagal menyimpan perubahan. Coba lagi." };
  }

  if (!updated || updated.length === 0) {
    return { ok: false, error: "Kendaraan tidak ditemukan." };
  }

  const events: Array<{
    vehicle_id: string;
    kind: "tax_1y" | "stnk_5y";
    old_due: string;
    new_due: string;
    source: "web";
    actor_user_id: string;
  }> = [];

  if (parsed.data.taxDue !== existing.tax_1y_due) {
    events.push({
      vehicle_id: input.vehicleId,
      kind: "tax_1y",
      old_due: existing.tax_1y_due,
      new_due: parsed.data.taxDue,
      source: "web",
      actor_user_id: user.id,
    });
  }

  // Hanya perubahan antar tanggal yang bisa dicatat (old_due wajib).
  if (
    existing.stnk_5y_due &&
    newStnk &&
    newStnk !== existing.stnk_5y_due
  ) {
    events.push({
      vehicle_id: input.vehicleId,
      kind: "stnk_5y",
      old_due: existing.stnk_5y_due,
      new_due: newStnk,
      source: "web",
      actor_user_id: user.id,
    });
  }

  if (events.length > 0) {
    const { error: eventError } = await supabase
      .from("tax_events")
      .insert(events);

    if (eventError) {
      return {
        ok: false,
        error: "Perubahan tersimpan, tetapi riwayat gagal dicatat.",
      };
    }
  }

  return { ok: true };
}

// Menandai satu jatuh tempo sudah dibayar lalu menggesernya sesuai PRD 6.6.
// Bila STNK dibayar dan tanggalnya sama dengan pajak tahunan, pajak ikut +1 tahun.
export async function markPaid(input: {
  garageId: string;
  vehicleId: string;
  kind: "tax_1y" | "stnk_5y";
}): Promise<MarkPaidResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };
  }

  const { data: vehicle } = await supabase
    .from("vehicles")
    .select("id, tax_1y_due, stnk_5y_due")
    .eq("id", input.vehicleId)
    .eq("garage_id", input.garageId)
    .maybeSingle();

  if (!vehicle) {
    return { ok: false, error: "Kendaraan tidak ditemukan." };
  }

  const stnk = vehicle.stnk_5y_due;
  if (input.kind === "stnk_5y" && !stnk) {
    return { ok: false, error: "Kendaraan ini tidak punya jatuh tempo STNK." };
  }

  const payload: TablesUpdate<"vehicles"> = {
    updated_at: new Date().toISOString(),
  };
  const events: Array<{
    vehicle_id: string;
    kind: "tax_1y" | "stnk_5y";
    old_due: string;
    new_due: string;
    source: "web";
    actor_user_id: string;
  }> = [];

  if (input.kind === "tax_1y") {
    const newDue = shiftDue(vehicle.tax_1y_due, "tax_1y");
    payload.tax_1y_due = newDue;
    events.push({
      vehicle_id: input.vehicleId,
      kind: "tax_1y",
      old_due: vehicle.tax_1y_due,
      new_due: newDue,
      source: "web",
      actor_user_id: user.id,
    });
  } else if (stnk) {
    const newStnk = shiftDue(stnk, "stnk_5y");
    payload.stnk_5y_due = newStnk;
    events.push({
      vehicle_id: input.vehicleId,
      kind: "stnk_5y",
      old_due: stnk,
      new_due: newStnk,
      source: "web",
      actor_user_id: user.id,
    });

    // Tanggal STNK sama dengan pajak tahunan: pajak ikut bergeser +1 tahun.
    if (stnk === vehicle.tax_1y_due) {
      const newTax = shiftDue(vehicle.tax_1y_due, "tax_1y");
      payload.tax_1y_due = newTax;
      events.push({
        vehicle_id: input.vehicleId,
        kind: "tax_1y",
        old_due: vehicle.tax_1y_due,
        new_due: newTax,
        source: "web",
        actor_user_id: user.id,
      });
    }
  }

  const { data: updated, error } = await supabase
    .from("vehicles")
    .update(payload)
    .eq("id", input.vehicleId)
    .eq("garage_id", input.garageId)
    .select("id");

  if (error || !updated || updated.length === 0) {
    return { ok: false, error: "Gagal memperbarui jatuh tempo. Coba lagi." };
  }

  const { error: eventError } = await supabase
    .from("tax_events")
    .insert(events);

  if (eventError) {
    return {
      ok: false,
      error: "Jatuh tempo diperbarui, tetapi riwayat gagal dicatat.",
    };
  }

  return { ok: true };
}

// Semua anggota boleh menonaktifkan/mengaktifkan (RLS update anggota).
export async function setVehicleActive(input: {
  garageId: string;
  vehicleId: string;
  active: boolean;
}): Promise<VehicleActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };
  }

  const { data: updated, error } = await supabase
    .from("vehicles")
    .update({ active: input.active, updated_at: new Date().toISOString() })
    .eq("id", input.vehicleId)
    .eq("garage_id", input.garageId)
    .select("id");

  if (error || !updated || updated.length === 0) {
    return {
      ok: false,
      error: "Gagal memperbarui status kendaraan. Coba lagi.",
    };
  }

  return { ok: true };
}

// Hapus hanya Owner (D-13); RLS vehicles_delete_owner menegakkannya juga.
export async function deleteVehicle(input: {
  garageId: string;
  vehicleId: string;
}): Promise<VehicleActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };
  }

  const { data: membership } = await supabase
    .from("garage_members")
    .select("role")
    .eq("garage_id", input.garageId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (membership?.role !== "owner") {
    return { ok: false, error: "Hanya Owner yang dapat menghapus kendaraan." };
  }

  const { data: deleted, error } = await supabase
    .from("vehicles")
    .delete()
    .eq("id", input.vehicleId)
    .eq("garage_id", input.garageId)
    .select("id");

  if (error || !deleted || deleted.length === 0) {
    return { ok: false, error: "Gagal menghapus kendaraan. Coba lagi." };
  }

  return { ok: true };
}
