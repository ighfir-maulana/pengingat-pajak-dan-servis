import { format, parseISO, subDays } from "date-fns";

import { daysUntil, type DueKind } from "./dates";

// Offset pengingat yang dipakai worker dan tampilan "Jadwal pengingat"
// (DESIGN.md bagian 6.2). Diekspor agar keduanya tidak pernah berbeda.
export const REMINDER_OFFSETS = [30, 7, 1] as const;
const CATCH_UP_DAYS = 3;

export interface ReminderVehicle {
  id: string;
  garage_id: string;
  tax_1y_due: string;
  stnk_5y_due: string | null;
  active: boolean;
}

export interface ReminderMember {
  garage_id: string;
  user_id: string;
}

export interface DueReminder {
  user_id: string;
  vehicle_id: string;
  kind: DueKind;
  offset_days: number;
  due_date: string;
}

// Fungsi murni (tanpa I/O) sesuai ARCHITECTURE.md bagian 9.1 langkah 4.
// Untuk tiap jatuh tempo, buat pengingat bila `days >= 0`, `days <= offset`,
// dan `days >= offset - 3` (catch-up 3 hari). Satu pengingat per
// (penerima, kendaraan, jenis, offset, due_date).
export function computeDueReminders(
  vehicles: readonly ReminderVehicle[],
  members: readonly ReminderMember[],
  today: string,
): DueReminder[] {
  const membersByGarage = new Map<string, string[]>();
  for (const member of members) {
    const list = membersByGarage.get(member.garage_id);
    if (list === undefined) {
      membersByGarage.set(member.garage_id, [member.user_id]);
    } else {
      list.push(member.user_id);
    }
  }

  const reminders: DueReminder[] = [];
  const seen = new Set<string>();

  for (const vehicle of vehicles) {
    if (!vehicle.active) {
      continue;
    }

    const recipients = membersByGarage.get(vehicle.garage_id);
    if (recipients === undefined) {
      continue;
    }

    const dues: Array<{ kind: DueKind; due: string | null }> = [
      { kind: "tax_1y", due: vehicle.tax_1y_due },
      { kind: "stnk_5y", due: vehicle.stnk_5y_due },
    ];

    for (const { kind, due } of dues) {
      if (due === null) {
        continue;
      }

      const days = daysUntil(due, today);
      if (days < 0) {
        continue;
      }

      for (const offset of REMINDER_OFFSETS) {
        if (days > offset || days < offset - CATCH_UP_DAYS) {
          continue;
        }

        for (const userId of recipients) {
          const key = `${userId}|${vehicle.id}|${kind}|${offset}|${due}`;
          if (seen.has(key)) {
            continue;
          }
          seen.add(key);
          reminders.push({
            user_id: userId,
            vehicle_id: vehicle.id,
            kind,
            offset_days: offset,
            due_date: due,
          });
        }
      }
    }
  }

  return reminders;
}

export interface UpcomingReminder {
  vehicle_id: string;
  kind: DueKind;
  due_date: string;
  offset_days: number;
  /** Tanggal pengingat dikirim: `due_date - offset_days`. */
  remind_on: string;
}

export interface ReminderDue {
  vehicle_id: string;
  kind: DueKind;
  due_date: string;
}

// Jadwal pengingat untuk dasbor (DESIGN.md bagian 6.2): tanggal
// `jatuh tempo - offset` yang belum lewat (termasuk hari ini), urut terdekat,
// maksimal `limit` baris. Murni tanpa I/O agar mudah diuji.
export function computeUpcomingReminders(
  dues: readonly ReminderDue[],
  today: string,
  limit = 8,
): UpcomingReminder[] {
  const upcoming: UpcomingReminder[] = [];

  for (const due of dues) {
    for (const offset of REMINDER_OFFSETS) {
      const remindOn = format(
        subDays(parseISO(due.due_date), offset),
        "yyyy-MM-dd",
      );
      if (remindOn < today) {
        continue;
      }
      upcoming.push({
        vehicle_id: due.vehicle_id,
        kind: due.kind,
        due_date: due.due_date,
        offset_days: offset,
        remind_on: remindOn,
      });
    }
  }

  upcoming.sort(
    (a, b) =>
      a.remind_on.localeCompare(b.remind_on) ||
      a.due_date.localeCompare(b.due_date) ||
      b.offset_days - a.offset_days ||
      a.vehicle_id.localeCompare(b.vehicle_id),
  );

  return upcoming.slice(0, limit);
}
