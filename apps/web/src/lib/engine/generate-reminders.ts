import "server-only";

import {
  buildReminderEmail,
  buildReminderMessage,
  computeDueReminders,
  computeServiceReminders,
  orderReminderItems,
  OUTBOX_PAYLOAD_AAD,
  todayJakarta,
  type DueKind,
  type OutboxPayload,
  type ReminderItem,
} from "@garage/shared";

import { decrypt, encrypt } from "@/lib/crypto";
import { createAdminClient } from "@/lib/supabase/admin";

interface GeneratedItem extends ReminderItem {
  reminderId: string;
}

export interface GenerateRemindersResult {
  /** Jumlah baris message_outbox baru (0 bila dijalankan ulang di hari sama). */
  created: number;
}

// Langkah 3-7 ARCHITECTURE.md bagian 9.1. Hanya menulis ke tabel; tidak
// pernah mengirim pesan (web tidak mengirim pesan).
export async function generateReminders(
  options: {
    today?: string;
  } = {},
): Promise<GenerateRemindersResult> {
  const admin = createAdminClient();
  const today = options.today ?? todayJakarta();

  // 3. Ambil kendaraan (aktif + nonaktif), anggota, dan nama garasi.
  const [vehiclesResult, membersResult, garagesResult, serviceResult] =
    await Promise.all([
      admin
        .from("vehicles")
        .select(
          "id, garage_id, kind, label, plat_enc, tax_1y_due, stnk_5y_due, active",
        ),
      admin.from("garage_members").select("garage_id, user_id"),
      admin.from("garages").select("id, name"),
      admin.from("service_items").select("id, vehicle_id, name, next_due"),
    ]);

  if (vehiclesResult.error) {
    throw vehiclesResult.error;
  }
  if (membersResult.error) {
    throw membersResult.error;
  }
  if (garagesResult.error) {
    throw garagesResult.error;
  }
  if (serviceResult.error) {
    throw serviceResult.error;
  }
  const serviceItems = serviceResult.data ?? [];
  const serviceById = new Map(serviceItems.map((item) => [item.id, item]));

  const vehicles = vehiclesResult.data ?? [];
  const members = membersResult.data ?? [];
  const garageNames = new Map(
    (garagesResult.data ?? []).map((garage) => [garage.id, garage.name]),
  );

  // 4. Buat baris reminders yang jatuh tempo (on conflict do nothing).
  const due = computeDueReminders(vehicles, members, today);
  const serviceDue = computeServiceReminders(
    serviceItems,
    vehicles,
    members,
    today,
  );
  const dueRows = [
    ...due.map((reminder) => ({
      user_id: reminder.user_id,
      vehicle_id: reminder.vehicle_id,
      kind: reminder.kind as string,
      offset_days: reminder.offset_days,
      due_date: reminder.due_date,
      service_item_id: null as string | null,
    })),
    ...serviceDue.map((reminder) => ({
      user_id: reminder.user_id,
      vehicle_id: reminder.vehicle_id,
      kind: "service",
      offset_days: reminder.offset_days,
      due_date: reminder.due_date,
      service_item_id: reminder.service_item_id as string | null,
    })),
  ];
  if (dueRows.length > 0) {
    const { error } = await admin.from("reminders").upsert(dueRows, {
      onConflict:
        "user_id,vehicle_id,kind,offset_days,due_date,service_item_id",
      ignoreDuplicates: true,
    });
    if (error) {
      throw error;
    }
  }

  // 5. Batalkan pengingat terbuka yang tanggalnya tidak cocok lagi atau
  // kendaraannya nonaktif.
  const { data: openReminders, error: openError } = await admin
    .from("reminders")
    .select("id, user_id, vehicle_id, kind, due_date, status, service_item_id")
    .in("status", ["pending", "queued", "snoozed"]);
  if (openError) {
    throw openError;
  }

  const vehicleById = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]));
  const staleIds: string[] = [];
  // Penerima harus masih anggota garasi kendaraan itu.
  const memberKeys = new Set(
    members.map((member) => `${member.garage_id}:${member.user_id}`),
  );

  for (const reminder of openReminders ?? []) {
    const vehicle = vehicleById.get(reminder.vehicle_id);
    if (
      !vehicle ||
      !vehicle.active ||
      !memberKeys.has(`${vehicle.garage_id}:${reminder.user_id}`)
    ) {
      staleIds.push(reminder.id);
      continue;
    }
    if (reminder.kind === "service") {
      const item = reminder.service_item_id
        ? serviceById.get(reminder.service_item_id)
        : undefined;
      if (!item || item.next_due !== reminder.due_date) {
        staleIds.push(reminder.id);
      }
      continue;
    }
    if (reminder.kind === "tax_1y" || reminder.kind === "stnk_5y") {
      const currentDue =
        reminder.kind === "tax_1y" ? vehicle.tax_1y_due : vehicle.stnk_5y_due;
      if (currentDue !== reminder.due_date) {
        staleIds.push(reminder.id);
      }
    }
  }

  if (staleIds.length > 0) {
    const { error } = await admin
      .from("reminders")
      .update({ status: "cancelled" })
      .in("id", staleIds);
    if (error) {
      throw error;
    }
  }

  // 6. Kumpulkan pengingat yang masuk ringkasan hari ini: pending + snoozed
  // yang sudah waktunya.
  const [pendingResult, snoozedResult] = await Promise.all([
    admin
      .from("reminders")
      .select(
        "id, user_id, vehicle_id, kind, offset_days, due_date, status, service_item_id",
      )
      .eq("status", "pending")
      // Pengingat hanya dibuat untuk jatuh tempo yang belum lewat. Baris
      // pending yang tertinggal dari jadwal lama tidak boleh dikirim lagi
      // setelah kanal penerima kembali tersedia.
      .gte("due_date", today),
    admin
      .from("reminders")
      .select(
        "id, user_id, vehicle_id, kind, offset_days, due_date, status, service_item_id",
      )
      .eq("status", "snoozed")
      .lte("snoozed_until", today),
  ]);

  if (pendingResult.error) {
    throw pendingResult.error;
  }
  if (snoozedResult.error) {
    throw snoozedResult.error;
  }

  const digestRows = [
    ...(pendingResult.data ?? []),
    ...(snoozedResult.data ?? []),
  ];
  if (digestRows.length === 0) {
    return { created: 0 };
  }

  const rowsByUser = new Map<string, typeof digestRows>();
  for (const row of digestRows) {
    const list = rowsByUser.get(row.user_id);
    if (list === undefined) {
      rowsByUser.set(row.user_id, [row]);
    } else {
      list.push(row);
    }
  }

  const userIds = Array.from(rowsByUser.keys());
  const { data: profiles, error: profileError } = await admin
    .from("profiles")
    .select("id, display_name, wa_verified_at, wa_opt_out, email_reminders")
    .in("id", userIds);
  if (profileError) {
    throw profileError;
  }

  const profileById = new Map(
    (profiles ?? []).map((profile) => [profile.id, profile]),
  );
  const garageUrl = `${process.env.APP_URL ?? ""}/garages`;

  let created = 0;

  // 7. Satu baris message_outbox per penerima.
  for (const [userId, rows] of rowsByUser) {
    const profile = profileById.get(userId);
    if (!profile) {
      continue;
    }

    const useWhatsApp = profile.wa_verified_at !== null && !profile.wa_opt_out;
    const useEmail = !useWhatsApp && profile.email_reminders;
    if (!useWhatsApp && !useEmail) {
      continue;
    }

    // Ambil email akun untuk fallback / kanal email.
    const authUser = await admin.auth.admin.getUserById(userId);
    const email = authUser.data.user?.email ?? null;
    if (useEmail && !email) {
      continue;
    }

    const items: GeneratedItem[] = [];
    for (const row of rows) {
      if (
        row.kind !== "tax_1y" &&
        row.kind !== "stnk_5y" &&
        row.kind !== "service"
      ) {
        continue;
      }
      const serviceItem =
        row.kind === "service" && row.service_item_id
          ? serviceById.get(row.service_item_id)
          : undefined;
      if (row.kind === "service" && !serviceItem) {
        continue;
      }
      const vehicle = vehicleById.get(row.vehicle_id);
      if (!vehicle) {
        continue;
      }

      let plat: string;
      try {
        plat = decrypt(vehicle.plat_enc, "vehicles.plat");
      } catch {
        continue;
      }

      items.push({
        reminderId: row.id,
        label: vehicle.label,
        plat,
        kind: row.kind as DueKind | "service",
        ...(serviceItem ? { serviceName: serviceItem.name } : {}),
        dueDate: row.due_date,
        offsetDays: row.offset_days,
        garageName: garageNames.get(vehicle.garage_id) ?? "Garasi",
      });
    }

    if (items.length === 0) {
      continue;
    }

    // Urutan yang sama dengan penomoran pada pesan/email.
    const ordered = orderReminderItems(items);
    const payloadItems = ordered.map((item, index) => ({
      n: index + 1,
      reminder_id: item.reminderId,
    }));

    const recipientName = profile.display_name;
    const channel = useWhatsApp ? "whatsapp" : "email";

    let payload: OutboxPayload;
    if (useWhatsApp) {
      payload = {
        text: buildReminderMessage({ recipientName, items: ordered }),
        items: payloadItems,
        ...(email
          ? {
              email: buildReminderEmail(ordered, {
                recipientName,
                garageUrl,
                reason: "wa_failed",
                today,
              }),
            }
          : {}),
      };
    } else {
      const built = buildReminderEmail(ordered, {
        recipientName,
        garageUrl,
        reason: "no_wa",
        today,
      });
      payload = {
        text: built.text,
        subject: built.subject,
        items: payloadItems,
      };
    }

    const { data: inserted, error: insertError } = await admin
      .from("message_outbox")
      .upsert(
        {
          recipient_user_id: userId,
          channel,
          kind: "reminder",
          payload_enc: encrypt(JSON.stringify(payload), OUTBOX_PAYLOAD_AAD),
          dedupe_key: `rem:${userId}:${today}:${channel}`,
        },
        { onConflict: "dedupe_key", ignoreDuplicates: true },
      )
      .select("id");

    if (insertError) {
      throw insertError;
    }

    created += inserted?.length ?? 0;

    // 7c. Tandai pengingat terkait sebagai queued.
    const { error: queueError } = await admin
      .from("reminders")
      .update({ status: "queued" })
      .in(
        "id",
        ordered.map((item) => item.reminderId),
      )
      .in("status", ["pending", "snoozed"]);
    if (queueError) {
      throw queueError;
    }
  }

  return { created };
}
