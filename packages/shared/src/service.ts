import { addMonths, format, parseISO } from "date-fns";

import { daysUntil } from "./dates";
import type { VehicleKind } from "./types";

// Offset pengingat servis (PRD 6.10): H-14 dan H-1.
export const SERVICE_REMINDER_OFFSETS = [14, 1] as const;
const CATCH_UP_DAYS = 3;

export interface ServicePreset {
  key: string;
  name: string;
  intervalMonths: number;
  /** Penjelasan singkat dasar interval, tampil di form. */
  hint: string;
}

// Saran item servis bawaan (DECISIONS Q-04). Berbasis waktu saja: interval
// dipilih konservatif agar setara "X km atau Y bulan, mana yang lebih dulu".
// Patokan umum; buku servis kendaraan tetap acuan utama.
export const SERVICE_PRESETS: Record<VehicleKind, readonly ServicePreset[]> = {
  motor: [
    {
      key: "oli_mesin",
      name: "Ganti oli mesin",
      intervalMonths: 3,
      hint: "Sekitar 2.000-4.000 km, lebih cepat untuk pemakaian macet.",
    },
    {
      key: "servis_berkala",
      name: "Servis berkala",
      intervalMonths: 6,
      hint: "Pemeriksaan menyeluruh di bengkel; pabrikan umumnya 4-7 bulan.",
    },
    {
      key: "oli_gardan",
      name: "Ganti oli gardan",
      intervalMonths: 6,
      hint: "Untuk motor matic, sekitar tiap 8.000 km.",
    },
    {
      key: "minyak_rem",
      name: "Ganti minyak rem",
      intervalMonths: 24,
      hint: "Umumnya tiap 2 tahun.",
    },
  ],
  mobil: [
    {
      key: "oli_mesin",
      name: "Ganti oli mesin",
      intervalMonths: 6,
      hint: "Sekitar 5.000-10.000 km atau 6 bulan, tergantung jenis oli.",
    },
    {
      key: "servis_berkala",
      name: "Servis berkala",
      intervalMonths: 6,
      hint: "Servis di bengkel resmi umumnya tiap 6 bulan atau 10.000 km.",
    },
    {
      key: "rotasi_ban",
      name: "Rotasi ban",
      intervalMonths: 6,
      hint: "Sekitar tiap 10.000 km.",
    },
    {
      key: "minyak_rem",
      name: "Ganti minyak rem",
      intervalMonths: 24,
      hint: "Umumnya tiap 2 tahun.",
    },
    {
      key: "air_radiator",
      name: "Ganti air radiator",
      intervalMonths: 24,
      hint: "Sekitar tiap 2 tahun; tergantung jenis coolant.",
    },
    {
      key: "cek_aki",
      name: "Cek aki",
      intervalMonths: 6,
      hint: "Uji kondisi aki dua kali setahun.",
    },
  ],
};

// Jatuh tempo servis = tanggal terakhir + interval (bulan). date-fns
// menjepit ke akhir bulan (31 Agu + 6 bulan = 28/29 Feb).
export function computeServiceNextDue(
  lastDone: string,
  intervalMonths: number,
): string {
  return format(addMonths(parseISO(lastDone), intervalMonths), "yyyy-MM-dd");
}

export interface ReminderServiceItem {
  id: string;
  vehicle_id: string;
  next_due: string;
}

export interface ServiceReminderVehicle {
  id: string;
  garage_id: string;
  active: boolean;
}

export interface ServiceDueReminder {
  user_id: string;
  vehicle_id: string;
  service_item_id: string;
  offset_days: number;
  due_date: string;
}

// Seperti computeDueReminders tetapi untuk item servis: offset H-14 dan H-1,
// catch-up 3 hari, satu pengingat per (penerima, item, offset, due_date).
export function computeServiceReminders(
  items: readonly ReminderServiceItem[],
  vehicles: readonly ServiceReminderVehicle[],
  members: ReadonlyArray<{ garage_id: string; user_id: string }>,
  today: string,
): ServiceDueReminder[] {
  const vehicleById = new Map(vehicles.map((v) => [v.id, v]));
  const reminders: ServiceDueReminder[] = [];

  for (const item of items) {
    const vehicle = vehicleById.get(item.vehicle_id);
    if (!vehicle || !vehicle.active) {
      continue;
    }

    const days = daysUntil(item.next_due, today);
    if (days < 0) {
      continue;
    }

    for (const offset of SERVICE_REMINDER_OFFSETS) {
      if (days > offset || days < offset - CATCH_UP_DAYS) {
        continue;
      }
      const recipients = new Set(
        members
          .filter((member) => member.garage_id === vehicle.garage_id)
          .map((member) => member.user_id),
      );
      for (const userId of recipients) {
        reminders.push({
          user_id: userId,
          vehicle_id: vehicle.id,
          service_item_id: item.id,
          offset_days: offset,
          due_date: item.next_due,
        });
      }
    }
  }

  return reminders;
}
