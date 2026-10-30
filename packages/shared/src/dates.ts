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

export interface DueShift {
  kind: DueKind;
  oldDue: string;
  newDue: string;
}

export interface PaidDueShift {
  taxDue: string;
  stnkDue: string | null;
  changes: DueShift[];
}

// Aturan geser setelah "sudah dibayar" (PRD 6.6): pajak tahunan +1 tahun,
// STNK 5 tahunan +5 tahun, dan pajak ikut +1 tahun bila tanggal STNK sama.
// Fungsi murni agar web dan worker memakai aturan yang sama.
export function applyPaidDue(input: {
  kind: DueKind;
  taxDue: string;
  stnkDue?: string | null;
}): PaidDueShift {
  const stnkDue = input.stnkDue ?? null;

  if (input.kind === "tax_1y") {
    const newTax = shiftDue(input.taxDue, "tax_1y");
    return {
      taxDue: newTax,
      stnkDue,
      changes: [{ kind: "tax_1y", oldDue: input.taxDue, newDue: newTax }],
    };
  }

  if (stnkDue === null) {
    return { taxDue: input.taxDue, stnkDue, changes: [] };
  }

  const newStnk = shiftDue(stnkDue, "stnk_5y");
  const changes: DueShift[] = [
    { kind: "stnk_5y", oldDue: stnkDue, newDue: newStnk },
  ];

  if (stnkDue === input.taxDue) {
    const newTax = shiftDue(input.taxDue, "tax_1y");
    changes.push({ kind: "tax_1y", oldDue: input.taxDue, newDue: newTax });
    return { taxDue: newTax, stnkDue: newStnk, changes };
  }

  return { taxDue: input.taxDue, stnkDue: newStnk, changes };
}

// Tanggal kalender (`YYYY-MM-DD`) tidak punya zona waktu. Format di UTC agar
// hasilnya sama di mesin mana pun; timestamp tetap ditampilkan di WIB.
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function formatDue(iso: string, pattern: string): string {
  if (DATE_ONLY_PATTERN.test(iso)) {
    return formatInTimeZone(
      new Date(`${iso}T00:00:00Z`),
      "UTC",
      pattern,
      { locale: localeId },
    );
  }
  return formatInTimeZone(parseISO(iso), JAKARTA_TZ, pattern, {
    locale: localeId,
  });
}

// Tanggal tampilan `12 Nov 2026` di zona Asia/Jakarta (DESIGN.md bagian 8).
export function formatDateId(iso: string): string {
  return formatDue(iso, "dd MMM yyyy");
}

// Tanggal ringkas untuk jadwal pengingat: `08 Nov` (DESIGN.md bagian 6.2).
export function formatShortDateId(iso: string): string {
  return formatDue(iso, "dd MMM");
}
