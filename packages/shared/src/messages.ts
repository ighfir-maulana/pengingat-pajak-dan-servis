import { format, parseISO } from "date-fns";
import { id as localeId } from "date-fns/locale";

import type { DueKind } from "./dates";
import { formatPlate } from "./plate";

// Format tanggal tampilan sesuai DESIGN.md bagian 8: "12 Nov 2026".
function formatDisplayDate(date: string): string {
  return format(parseISO(date), "dd MMM yyyy", { locale: localeId });
}

function offsetLabel(offsetDays: number): string {
  return `H-${offsetDays}`;
}

function waKindLabel(kind: DueKind): string {
  return kind === "stnk_5y"
    ? "ganti STNK dan pelat 5 tahunan"
    : "pajak tahunan";
}

function emailKindLabel(kind: DueKind): string {
  return kind === "stnk_5y" ? "STNK 5 tahunan" : "tahunan";
}

export interface ReminderMessageItem {
  label: string;
  plat: string;
  kind: DueKind;
  dueDate: string;
  offsetDays: number;
}

export interface ReminderMessageInput {
  recipientName: string;
  garageName: string;
  items: readonly ReminderMessageItem[];
}

// Pesan pengingat WhatsApp (PRD bagian 8). Item bernomor urut mulai 1.
export function buildReminderMessage(input: ReminderMessageInput): string {
  const itemLines = input.items.map(
    (item, index) =>
      `${index + 1}. ${item.label} (${formatPlate(item.plat)}): ${waKindLabel(item.kind)} jatuh tempo ${formatDisplayDate(item.dueDate)} (${offsetLabel(item.offsetDays)})`,
  );

  return [
    `Halo ${input.recipientName}, pengingat pajak kendaraan garasi ${input.garageName}:`,
    "",
    ...itemLines,
    "",
    "Balas *1 SUDAH* bila sudah dibayar, atau *1 TUNDA* untuk diingatkan besok.",
    "Balas *STOP* untuk berhenti menerima pesan ini.",
  ].join("\n");
}

export type ReplyKind =
  | "verified"
  | "sudah"
  | "tunda"
  | "batal"
  | "stop"
  | "mulai"
  | "ambiguous"
  | "unknown"
  | "no_active";

export interface ReplyVars {
  /** Label kendaraan (wajib untuk `sudah` dan `batal`). */
  label?: string;
  /** Tanggal jatuh tempo berikutnya/sebelumnya, YYYY-MM-DD (wajib untuk `sudah`/`batal`). */
  date?: string;
}

function requireLabelAndDate(
  kind: ReplyKind,
  vars: ReplyVars,
): { label: string; date: string } {
  if (vars.label === undefined || vars.date === undefined) {
    throw new Error(`buildReply("${kind}") membutuhkan label dan date.`);
  }
  return { label: vars.label, date: vars.date };
}

// Balasan bot (PRD bagian 8).
export function buildReply(kind: ReplyKind, vars: ReplyVars = {}): string {
  switch (kind) {
    case "verified":
      return "Nomor kamu sudah terverifikasi. Pengingat dikirim pukul 08:00 WIB. Balas STOP kapan saja untuk berhenti.";
    case "sudah": {
      const { label, date } = requireLabelAndDate(kind, vars);
      return `Tercatat: ${label} sudah diperpanjang. Jatuh tempo berikutnya ${formatDisplayDate(date)}. Salah catat? Balas BATAL dalam 10 menit.`;
    }
    case "tunda":
      return "Siap, saya ingatkan lagi besok pukul 08:00.";
    case "batal": {
      const { label, date } = requireLabelAndDate(kind, vars);
      return `Pembatalan berhasil. Jatuh tempo ${label} kembali ke ${formatDisplayDate(date)}.`;
    }
    case "stop":
      return "Pengingat WhatsApp dihentikan. Balas MULAI kapan saja untuk mengaktifkan lagi.";
    case "mulai":
      return "Pengingat WhatsApp aktif kembali.";
    case "ambiguous":
      return "Maksudnya kendaraan yang mana? Balas dengan nomor urut, misalnya 1 SUDAH.";
    case "unknown":
      return "Maaf, saya belum paham. Ketik BANTUAN untuk melihat daftar perintah.";
    case "no_active":
      return "Tidak ada pengingat yang menunggu balasan saat ini.";
  }
}

export interface ReminderEmailItem {
  label: string;
  plat: string;
  kind: DueKind;
  dueDate: string;
  daysLeft: number;
}

export interface ReminderEmailInput {
  recipientName: string;
  garageUrl: string;
  item: ReminderEmailItem;
}

export interface ReminderEmail {
  subject: string;
  text: string;
}

// Email fallback (PRD bagian 8).
export function buildReminderEmail(input: ReminderEmailInput): ReminderEmail {
  const { item } = input;
  const tanggal = formatDisplayDate(item.dueDate);

  const subject = `Pengingat: pajak ${item.label} jatuh tempo ${tanggal}`;

  const text = [
    `Halo ${input.recipientName},`,
    "",
    `Pajak ${emailKindLabel(item.kind)} untuk ${item.label} (${formatPlate(item.plat)}) jatuh tempo pada ${tanggal} (${item.daysLeft} hari lagi).`,
    "",
    `Buka garasi untuk menandai sudah dibayar atau mengubah tanggal: ${input.garageUrl}`,
    "",
    "Email ini dikirim karena pesan WhatsApp tidak terkirim.",
  ].join("\n");

  return { subject, text };
}
