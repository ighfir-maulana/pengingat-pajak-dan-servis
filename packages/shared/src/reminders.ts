import { daysUntil, type DueKind } from "./dates";

const OFFSET_DAYS = [30, 7, 1] as const;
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

      for (const offset of OFFSET_DAYS) {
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
