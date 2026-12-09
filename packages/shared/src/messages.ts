import { format, parseISO } from "date-fns";
import { id as localeId } from "date-fns/locale";

import { daysUntil, type DueKind } from "./dates";
import { formatPlate } from "./plate";

// Format tanggal tampilan sesuai DESIGN.md bagian 8: "12 Nov 2026".
function formatDisplayDate(date: string): string {
  return format(parseISO(date), "dd MMM yyyy", { locale: localeId });
}

function kindLabel(kind: DueKind): string {
  return kind === "stnk_5y"
    ? "ganti STNK dan pelat 5 tahunan"
    : "pajak tahunan";
}

// Nama servis dipakai apa adanya di tengah kalimat, huruf pertama dikecilkan
// ("Ganti oli mesin" -> "ganti oli mesin").
function itemKindLabel(item: {
  kind: DueKind | "service";
  serviceName?: string;
}): string {
  if (item.kind === "service") {
    const name = item.serviceName?.trim() || "servis rutin";
    return name.charAt(0).toLowerCase() + name.slice(1);
  }
  return kindLabel(item.kind);
}

function topic(items: readonly ReminderItem[]): string {
  const service = items.filter((item) => item.kind === "service").length;
  if (service === 0) {
    return "pajak kendaraan";
  }
  return service === items.length
    ? "servis kendaraan"
    : "pajak dan servis kendaraan";
}

function paidVerb(items: readonly ReminderItem[]): string {
  const service = items.filter((item) => item.kind === "service").length;
  if (service === 0) {
    return "dibayar";
  }
  return service === items.length ? "diservis" : "dibayar atau diservis";
}

export interface ReminderItem {
  label: string;
  plat: string;
  kind: DueKind | "service";
  /** Nama item servis; dipakai bila `kind` = "service". */
  serviceName?: string;
  dueDate: string;
  /** Offset pengingat (30/7/1), dipakai untuk label H-xx pada pesan WA. */
  offsetDays: number;
  /** Nama garasi pemilik item, untuk pengelompokan lintas garasi. */
  garageName: string;
}

interface GarageGroup<T extends ReminderItem> {
  garageName: string;
  items: T[];
}

function compareItems(a: ReminderItem, b: ReminderItem): number {
  if (a.dueDate !== b.dueDate) {
    return a.dueDate < b.dueDate ? -1 : 1;
  }
  return a.label.localeCompare(b.label);
}

// Kelompokkan per garasi; urutkan kelompok menurut jatuh tempo terdekat,
// lalu item di dalam kelompok menurut jatuh tempo (PRD bagian 8).
function groupByGarage<T extends ReminderItem>(
  items: readonly T[],
): GarageGroup<T>[] {
  const byGarage = new Map<string, T[]>();
  for (const item of items) {
    const list = byGarage.get(item.garageName);
    if (list === undefined) {
      byGarage.set(item.garageName, [item]);
    } else {
      list.push(item);
    }
  }

  const groups: GarageGroup<T>[] = Array.from(
    byGarage,
    ([garageName, list]) => ({
      garageName,
      items: [...list].sort(compareItems),
    }),
  );

  groups.sort((a, b) => {
    const firstA = a.items[0];
    const firstB = b.items[0];
    if (firstA.dueDate !== firstB.dueDate) {
      return firstA.dueDate < firstB.dueDate ? -1 : 1;
    }
    return a.garageName.localeCompare(b.garageName);
  });

  return groups;
}

// Urutan tampilan item (sama dengan urutan bernomor pada pesan/email).
// Dipakai pembangkit pengingat agar nomor `n` pada payload cocok dengan pesan.
export function orderReminderItems<T extends ReminderItem>(
  items: readonly T[],
): T[] {
  return groupByGarage(items).flatMap((group) => group.items);
}

function ensureNonEmpty(items: readonly ReminderItem[], fnName: string): void {
  if (items.length === 0) {
    throw new Error(`${fnName}: items tidak boleh kosong.`);
  }
}

function formatItemLine(item: ReminderItem, dueSuffix: string): string {
  return `${item.label} (${formatPlate(item.plat)}): ${itemKindLabel(item)} jatuh tempo ${formatDisplayDate(item.dueDate)} (${dueSuffix})`;
}

// Baris item bernomor (1..N) per kelompok garasi. Bila lintas garasi,
// tiap kelompok diberi judul nama garasi.
function renderItemLines<T extends ReminderItem>(
  groups: GarageGroup<T>[],
  multiGarage: boolean,
  renderItem: (item: T, n: number) => string,
): string[] {
  const lines: string[] = [];
  let n = 1;
  for (const group of groups) {
    lines.push("");
    if (multiGarage) {
      lines.push(`${group.garageName}:`);
    }
    for (const item of group.items) {
      lines.push(renderItem(item, n));
      n += 1;
    }
  }
  return lines;
}

export interface ReminderMessageInput {
  recipientName: string;
  items: readonly ReminderItem[];
}

// Pesan pengingat WhatsApp (PRD bagian 8). Item bernomor urut mulai 1,
// diurutkan dari jatuh tempo terdekat, dikelompokkan per garasi bila perlu.
export function buildReminderMessage(input: ReminderMessageInput): string {
  ensureNonEmpty(input.items, "buildReminderMessage");
  const groups = groupByGarage(input.items);
  const multiGarage = groups.length > 1;

  const header = multiGarage
    ? `Halo ${input.recipientName}, pengingat ${topic(input.items)}:`
    : `Halo ${input.recipientName}, pengingat ${topic(input.items)} garasi ${groups[0].garageName}:`;

  const lines = [
    header,
    ...renderItemLines(
      groups,
      multiGarage,
      (item, n) => `${n}. ${formatItemLine(item, `H-${item.offsetDays}`)}`,
    ),
    "",
    `Balas *1 SUDAH* bila sudah ${paidVerb(input.items)}, atau *1 TUNDA* untuk diingatkan besok.`,
    "Balas *STOP* untuk berhenti menerima pesan ini.",
  ];

  return lines.join("\n");
}

export type EmailReason = "wa_failed" | "no_wa";

export interface ReminderEmailContext {
  recipientName: string;
  garageUrl: string;
  reason: EmailReason;
  /** Tanggal hari ini (YYYY-MM-DD) untuk menghitung sisa hari. */
  today: string;
}

export interface ReminderEmail {
  subject: string;
  text: string;
}

function reasonText(reason: EmailReason): string {
  switch (reason) {
    case "wa_failed":
      return "Email ini dikirim karena pesan WhatsApp tidak terkirim.";
    case "no_wa":
      return "Email ini dikirim karena nomor WhatsApp kamu belum terverifikasi atau pengingat WhatsApp dihentikan.";
  }
}

function buildEmailSubject(items: readonly ReminderItem[]): string {
  if (items.length === 1) {
    const item = items[0];
    const what =
      item.kind === "service" ? itemKindLabel(item) : `pajak ${item.label}`;
    const who = item.kind === "service" ? ` ${item.label}` : "";
    return `Pengingat: ${what}${who} jatuh tempo ${formatDisplayDate(item.dueDate)}`;
  }

  const nearest = items.reduce(
    (min, item) => (item.dueDate < min ? item.dueDate : min),
    items[0].dueDate,
  );
  return `Pengingat: ${items.length} jatuh tempo ${topic(items)}, terdekat ${formatDisplayDate(nearest)}`;
}

// Email gabungan (fallback atau penerima tanpa WA aktif) — PRD bagian 8.
// Satu bentuk untuk satu atau banyak item; item dikelompokkan per garasi
// dan diurutkan dari jatuh tempo terdekat.
export function buildReminderEmail(
  items: readonly ReminderItem[],
  ctx: ReminderEmailContext,
): ReminderEmail {
  ensureNonEmpty(items, "buildReminderEmail");
  const groups = groupByGarage(items);
  const multiGarage = groups.length > 1;

  const intro = multiGarage
    ? `Pengingat ${topic(items)}:`
    : `Pengingat ${topic(items)} garasi ${groups[0].garageName}:`;

  const lines = [
    `Halo ${ctx.recipientName},`,
    "",
    intro,
    ...renderItemLines(
      groups,
      multiGarage,
      (item, n) =>
        `${n}. ${formatItemLine(item, `${daysUntil(item.dueDate, ctx.today)} hari lagi`)}`,
    ),
    "",
    `Buka garasi untuk menandai sudah ${paidVerb(items)} atau mengubah tanggal: ${ctx.garageUrl}`,
    "",
    reasonText(ctx.reason),
  ];

  return {
    subject: buildEmailSubject(items),
    text: lines.join("\n"),
  };
}

export type ReplyKind =
  | "verified"
  | "sudah"
  | "sudah_servis"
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
    case "sudah_servis": {
      const { label, date } = requireLabelAndDate(kind, vars);
      return `Tercatat: ${label} sudah diservis. Servis berikutnya ${formatDisplayDate(date)}. Salah catat? Balas BATAL dalam 10 menit.`;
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

export interface StatusReplyItem {
  label: string;
  kind: DueKind | "service";
  /** Nama item servis; dipakai bila `kind` = "service". */
  serviceName?: string;
  dueDate: string;
}

// Ringkasan STATUS (ARCHITECTURE.md bagian 9.3 langkah 7): tiga jatuh tempo
// terdekat, sudah diurutkan pemanggil.
export function buildStatusReply(items: readonly StatusReplyItem[]): string {
  if (items.length === 0) {
    return "Belum ada jatuh tempo yang tercatat.";
  }

  const lines = ["Jatuh tempo terdekat:"];
  items.forEach((item, index) => {
    lines.push(
      `${index + 1}. ${item.label}: ${itemKindLabel(item)} ${formatDisplayDate(item.dueDate)}`,
    );
  });
  return lines.join("\n");
}

// Daftar perintah BANTUAN (PRD bagian 6.6).
export function buildHelpReply(): string {
  return [
    "Daftar perintah:",
    "1 SUDAH - tandai sudah dibayar atau diservis",
    "1 TUNDA - ingatkan lagi besok",
    "BATAL - batalkan SUDAH terakhir (maks 10 menit)",
    "STATUS - jatuh tempo terdekat",
    "STOP - hentikan pengingat WhatsApp",
    "MULAI - aktifkan pengingat WhatsApp",
    "BANTUAN - tampilkan daftar ini",
  ].join("\n");
}
