"use server";

import { computeServiceNextDue, todayJakarta } from "@garage/shared";

import { createClient } from "@/lib/supabase/server";

export type ServiceResult = { ok: true } | { ok: false; error: string };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function validate(input: {
  name?: string;
  intervalMonths?: number;
  lastDone?: string;
}): string | null {
  if (input.name !== undefined) {
    const name = input.name.trim();
    if (name.length < 1 || name.length > 60) {
      return "Nama servis 1-60 karakter.";
    }
  }
  if (input.intervalMonths !== undefined) {
    const months = input.intervalMonths;
    if (!Number.isInteger(months) || months < 1 || months > 120) {
      return "Interval harus 1-120 bulan.";
    }
  }
  if (input.lastDone !== undefined) {
    if (!DATE_RE.test(input.lastDone) || Number.isNaN(Date.parse(input.lastDone))) {
      return "Tanggal servis terakhir tidak valid.";
    }
    if (input.lastDone > todayJakarta()) {
      return "Tanggal servis terakhir tidak boleh di masa depan.";
    }
  }
  return null;
}

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

const SESSION_ERROR = "Sesi berakhir. Silakan masuk lagi.";

export async function addServiceItem(input: {
  vehicleId: string;
  name: string;
  intervalMonths: number;
  lastDone: string;
}): Promise<ServiceResult> {
  const invalid = validate(input);
  if (invalid) {
    return { ok: false, error: invalid };
  }
  const { supabase, user } = await requireUser();
  if (!user) {
    return { ok: false, error: SESSION_ERROR };
  }

  const { error } = await supabase.from("service_items").insert({
    vehicle_id: input.vehicleId,
    name: input.name.trim(),
    interval_months: input.intervalMonths,
    last_done: input.lastDone,
    next_due: computeServiceNextDue(input.lastDone, input.intervalMonths),
  });

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "Servis dengan nama ini sudah ada." };
    }
    return { ok: false, error: "Gagal menyimpan servis. Coba lagi." };
  }
  return { ok: true };
}

// Ubah nama atau interval; jatuh tempo dihitung ulang dari servis terakhir.
export async function updateServiceItem(input: {
  itemId: string;
  name: string;
  intervalMonths: number;
}): Promise<ServiceResult> {
  const invalid = validate(input);
  if (invalid) {
    return { ok: false, error: invalid };
  }
  const { supabase, user } = await requireUser();
  if (!user) {
    return { ok: false, error: SESSION_ERROR };
  }

  const { data: item } = await supabase
    .from("service_items")
    .select("last_done")
    .eq("id", input.itemId)
    .maybeSingle();
  if (!item) {
    return { ok: false, error: "Servis tidak ditemukan." };
  }

  const { error } = await supabase
    .from("service_items")
    .update({
      name: input.name.trim(),
      interval_months: input.intervalMonths,
      next_due: computeServiceNextDue(item.last_done, input.intervalMonths),
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.itemId);

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "Servis dengan nama ini sudah ada." };
    }
    return { ok: false, error: "Gagal menyimpan servis. Coba lagi." };
  }
  return { ok: true };
}

export async function deleteServiceItem(input: {
  itemId: string;
}): Promise<ServiceResult> {
  const { supabase, user } = await requireUser();
  if (!user) {
    return { ok: false, error: SESSION_ERROR };
  }
  const { error } = await supabase
    .from("service_items")
    .delete()
    .eq("id", input.itemId);
  if (error) {
    return { ok: false, error: "Gagal menghapus servis. Coba lagi." };
  }
  return { ok: true };
}

// "Sudah servis": servis terakhir = hari ini, jatuh tempo dihitung ulang.
export async function markServiceDone(input: {
  itemId: string;
}): Promise<ServiceResult> {
  const { supabase, user } = await requireUser();
  if (!user) {
    return { ok: false, error: SESSION_ERROR };
  }

  const { data: item } = await supabase
    .from("service_items")
    .select("interval_months")
    .eq("id", input.itemId)
    .maybeSingle();
  if (!item) {
    return { ok: false, error: "Servis tidak ditemukan." };
  }

  const today = todayJakarta();
  const { data: affected, error } = await supabase.rpc("mark_service_done", {
    p_item_id: input.itemId,
    p_new_last_done: today,
    p_new_next_due: computeServiceNextDue(today, item.interval_months),
  });
  if (error || !affected) {
    return { ok: false, error: "Gagal memperbarui servis. Coba lagi." };
  }
  return { ok: true };
}

export async function undoServiceDone(input: {
  logId: string;
}): Promise<ServiceResult> {
  const { supabase, user } = await requireUser();
  if (!user) {
    return { ok: false, error: SESSION_ERROR };
  }
  const { error } = await supabase.rpc("undo_service_done", {
    p_log_id: input.logId,
  });
  if (error) {
    if (error.message.includes("not_latest")) {
      return { ok: false, error: "Hanya servis terbaru yang bisa diurungkan." };
    }
    if (error.message.includes("not_undoable")) {
      return { ok: false, error: "Perubahan ini tidak bisa diurungkan." };
    }
    return { ok: false, error: "Gagal mengurungkan. Coba lagi." };
  }
  return { ok: true };
}
