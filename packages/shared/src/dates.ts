import { addYears, differenceInCalendarDays, format, parseISO } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { formatInTimeZone } from "date-fns-tz";

export type DueKind = "tax_1y" | "stnk_5y";
export type DueStatus = "aman" | "segera" | "mendesak" | "terlambat";

const JAKARTA_TZ = "Asia/Jakarta";

// Tanggal "hari ini" di Asia/Jakarta sebagai YYYY-MM-DD.
export function todayJakarta(now: Date = new Date()): string {
  return formatInTimeZone(now, JAKARTA_TZ, "yyyy-MM-dd");
}

// Selisih hari kalender: due - today. Positif bila due di masa depan.
export function daysUntil(due: string, today: string): number {
  return differenceInCalendarDays(parseISO(due), parseISO(today));
}

// Status menurut DESIGN.md bagian 2:
// aman > 30 hari; segera 8-30; mendesak 0-7; terlambat < 0.
export function statusFor(days: number): DueStatus {
  if (days < 0) {
    return "terlambat";
  }
  if (days <= 7) {
    return "mendesak";
  }
  if (days <= 30) {
    return "segera";
  }
  return "aman";
}

// Geser jatuh tempo: +1 tahun (tax_1y) atau +5 tahun (stnk_5y).
// addYears menggeser 29 Feb ke 28 Feb pada tahun tujuan yang bukan kabisat.
export function shiftDue(due: string, kind: DueKind): string {
  const years = kind === "stnk_5y" ? 5 : 1;
  return format(addYears(parseISO(due), years), "yyyy-MM-dd");
}

// Tanggal tampilan `12 Nov 2026` di zona Asia/Jakarta (DESIGN.md bagian 8).
export function formatDateId(iso: string): string {
  return formatInTimeZone(parseISO(iso), JAKARTA_TZ, "dd MMM yyyy", {
    locale: localeId,
  });
}

// Tanggal ringkas untuk jadwal pengingat: `08 Nov` (DESIGN.md bagian 6.2).
export function formatShortDateId(iso: string): string {
  return formatInTimeZone(parseISO(iso), JAKARTA_TZ, "dd MMM", {
    locale: localeId,
  });
}
