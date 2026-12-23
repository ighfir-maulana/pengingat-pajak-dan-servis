"use server";

import {
  applyPaidDue,
  computeServiceNextDue,
  normalizePlate,
} from "@garage/shared";

import { blindIndex, decrypt, encrypt } from "@/lib/crypto";
import { createClient } from "@/lib/supabase/server";
import {
  vehicleCreateSchema,
  vehicleFormSchema,
  type VehicleCreateInput,
  type VehicleFormInput,
} from "@/lib/validators/vehicle";

export type CreateVehicleResult =
  /** servicesFailed: kendaraan tersimpan, tetapi pengingat servisnya tidak. */
  | { ok: true; id: string; servicesFailed: boolean }
  | { ok: false; error: string };

export type UpdateVehicleResult = { ok: true } | { ok: false; error: string };
export type MarkPaidResult = { ok: true } | { ok: false; error: string };
export type VehicleActionResult = { ok: true } | { ok: false; error: string };

// Data sensitif dienkripsi dengan AAD nama kolom; plat juga diberi blind index
// untuk mendeteksi duplikat tanpa mendekripsi (ARCHITECTURE §7).
export async function createVehicle(
  input: VehicleCreateInput & { garageId: string },
): Promise<CreateVehicleResult> {
  const parsed = vehicleCreateSchema.safeParse(input);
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

  if (parsed.data.services.length === 0) {
    return { ok: true, id: data.id, servicesFailed: false };
  }

  // Satu insert: semua servis tersimpan atau tidak sama sekali. Bila gagal,
  // kendaraan tetap ada dan pengguna diarahkan menambah servis dari detailnya.
  const { error: servicesError } = await supabase.from("service_items").insert(
    parsed.data.services.map((item) => ({
      vehicle_id: data.id,
      name: item.name,
      interval_months: item.intervalMonths,
      last_done: item.lastDone,
      next_due: computeServiceNextDue(item.lastDone, item.intervalMonths),
    })),
  );

  return { ok: true, id: data.id, servicesFailed: servicesError !== null };
}

function isReadable(platEnc: string): boolean {
  try {
    decrypt(platEnc, "vehicles.plat");
    return true;
  } catch {
    return false;
  }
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
    .select("id, tax_1y_due, stnk_5y_due, plat_enc, plat_hash")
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
  const newHash = blindIndex(normalized, "plat");
  // Plat yang tak terbaca ditulis ulang walau nomornya sama, agar pulih.
  const platChanged =
    newHash !== existing.plat_hash || !isReadable(existing.plat_enc);

  const events: Array<{
    vehicle_id: string;
    kind: "tax_1y" | "stnk_5y";
    old_due: string | null;
    new_due: string;
    source: "web";
  }> = [];

  if (parsed.data.taxDue !== existing.tax_1y_due) {
    events.push({
      vehicle_id: input.vehicleId,
      kind: "tax_1y",
      old_due: existing.tax_1y_due,
      new_due: parsed.data.taxDue,
      source: "web",
    });
  }

  // Termasuk saat tanggal STNK baru diisi pertama kali (old_due kosong).
  if (newStnk && newStnk !== existing.stnk_5y_due) {
    events.push({
      vehicle_id: input.vehicleId,
      kind: "stnk_5y",
      old_due: existing.stnk_5y_due,
      new_due: newStnk,
      source: "web",
    });
  }

  // Kendaraan dan riwayat ditulis dalam satu transaksi oleh fungsi database.
  const { data: affected, error } = await supabase.rpc(
    "update_vehicle_with_events",
    {
      p_vehicle_id: input.vehicleId,
      p_garage_id: input.garageId,
      p_kind: parsed.data.kind,
      p_label: parsed.data.label,
      p_owner_name_enc: ownerName
        ? encrypt(ownerName, "vehicles.owner_name")
        : null,
      p_tax_1y_due: parsed.data.taxDue,
      p_stnk_5y_due: newStnk,
      p_plat_enc: platChanged ? encrypt(normalized, "vehicles.plat") : null,
      p_plat_hash: platChanged ? newHash : null,
      p_events: events,
    },
  );

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "Plat ini sudah terdaftar di garasi ini." };
    }
    return { ok: false, error: "Gagal menyimpan perubahan. Coba lagi." };
  }

  if (!affected) {
    return { ok: false, error: "Kendaraan tidak ditemukan." };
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

  // Aturan PRD 6.6 di satu tempat bersama worker.
  const shift = applyPaidDue({
    kind: input.kind,
    taxDue: vehicle.tax_1y_due,
    stnkDue: stnk,
  });

  const taxDue =
    shift.changes.find((change) => change.kind === "tax_1y")?.newDue ?? null;
  const stnkDue =
    shift.changes.find((change) => change.kind === "stnk_5y")?.newDue ?? null;

  const events = shift.changes.map((change) => ({
    vehicle_id: input.vehicleId,
    kind: change.kind,
    old_due: change.oldDue,
    new_due: change.newDue,
    source: "web" as const,
  }));

  // Tanggal dan riwayat ditulis dalam satu transaksi oleh fungsi database.
  const { data: affected, error } = await supabase.rpc("mark_vehicle_paid", {
    p_vehicle_id: input.vehicleId,
    p_garage_id: input.garageId,
    p_tax_1y_due: taxDue,
    p_stnk_5y_due: stnkDue,
    p_events: events,
  });

  if (error || !affected) {
    return { ok: false, error: "Gagal memperbarui jatuh tempo. Coba lagi." };
  }

  return { ok: true };
}

// Urungkan perubahan jatuh tempo terakhir (mis. salah tekan "sudah dibayar").
export async function undoPaid(input: {
  eventId: string;
}): Promise<MarkPaidResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };
  }

  const { error } = await supabase.rpc("undo_vehicle_paid", {
    p_event_id: input.eventId,
  });

  if (error) {
    if (error.message.includes("not_latest")) {
      return { ok: false, error: "Hanya perubahan terbaru yang bisa diurungkan." };
    }
    if (error.message.includes("not_undoable")) {
      return { ok: false, error: "Perubahan ini tidak bisa diurungkan." };
    }
    return { ok: false, error: "Gagal mengurungkan. Coba lagi." };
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
