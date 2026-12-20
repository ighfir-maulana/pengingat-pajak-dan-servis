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
    `🔔 ${header}`,
    ...renderItemLines(
      groups,
      multiGarage,
      (item, n) =>
        `${n}. ${formatItemLine(item, item.offsetDays === 1 ? "besok" : `${item.offsetDays} hari lagi`)}`,
    ),
    "",
    "*Cara membalas:*",
    `• *${input.items.length > 1 ? "1 " : ""}SUDAH* bila sudah ${paidVerb(input.items)}`,
    `• *${input.items.length > 1 ? "1 " : ""}TUNDA* untuk diingatkan besok`,
    "• *STOP* untuk berhenti menerima pesan ini",
    "",
    SIGN_OFF,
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

const SIGN_OFF = "_— Asisten GarasiKita_";

function withSignOff(lines: string[]): string {
  return [...lines, "", SIGN_OFF].join("\n");
}

function relativeDays(dueDate: string, today: string): string {
  const days = daysUntil(dueDate, today);
  if (days < 0) {
    return `lewat ${-days} hari`;
  }
  if (days === 0) {
    return "hari ini";
  }
  if (days === 1) {
    return "besok";
  }
  return `${days} hari lagi`;
}

// Balasan bot (PRD bagian 8), dengan nada layanan pelanggan: sapaan,
// konfirmasi yang jelas, dan langkah berikutnya.
export function buildReply(kind: ReplyKind, vars: ReplyVars = {}): string {
  switch (kind) {
    case "verified":
      return withSignOff([
        "Terima kasih, nomor WhatsApp kamu sudah *terverifikasi* ✅",
        "",
        "Mulai sekarang saya akan mengirim pengingat pajak, STNK, dan servis kendaraan setiap pukul *08:00 WIB*, yaitu 30 hari, 7 hari, dan 1 hari sebelum jatuh tempo.",
        "",
        "Perintah yang bisa kamu pakai:",
        "• *STATUS* — lihat jatuh tempo terdekat",
        "• *BANTUAN* — daftar lengkap perintah",
        "• *STOP* — berhenti menerima pengingat",
      ]);
    case "sudah": {
      const { label, date } = requireLabelAndDate(kind, vars);
      return withSignOff([
        `Siap, sudah saya catat ✅ Pajak *${label}* sudah diperpanjang.`,
        "",
        `📅 Jatuh tempo berikutnya: *${formatDisplayDate(date)}*`,
        "Saya akan mengingatkan lagi menjelang tanggal tersebut.",
        "",
        "Salah catat? Balas *BATAL* dalam 10 menit.",
      ]);
    }
    case "sudah_servis": {
      const { label, date } = requireLabelAndDate(kind, vars);
      return withSignOff([
        `Siap, sudah saya catat ✅ *${label}* sudah diservis hari ini.`,
        "",
        `🔧 Servis berikutnya: *${formatDisplayDate(date)}*`,
        "Saya akan mengingatkan lagi menjelang tanggal tersebut.",
        "",
        "Salah catat? Balas *BATAL* dalam 10 menit.",
      ]);
    }
    case "tunda":
      return withSignOff([
        "Baik, pengingatnya saya tunda ⏰",
        "Saya akan mengingatkan lagi *besok pukul 08:00 WIB*.",
        "",
        "Kalau sudah dibayar atau diservis sebelum itu, cukup balas *SUDAH*.",
      ]);
    case "batal": {
      const { label, date } = requireLabelAndDate(kind, vars);
      return withSignOff([
        "Pembatalan berhasil ↩️",
        `Jatuh tempo *${label}* sudah saya kembalikan ke *${formatDisplayDate(date)}*, dan pengingatnya aktif lagi.`,
      ]);
    }
    case "stop":
      return withSignOff([
        "Baik, pengingat lewat WhatsApp sudah saya *hentikan* 🔕",
        "Pengingat tetap bisa dikirim lewat email bila diaktifkan di pengaturan akun.",
        "",
        "Ingin aktif lagi? Balas *MULAI* kapan saja.",
      ]);
    case "mulai":
      return withSignOff([
        "Pengingat WhatsApp sudah *aktif kembali* 🔔",
        "Pengingat berikutnya dikirim pukul 08:00 WIB. Balas *STATUS* untuk melihat jatuh tempo terdekat.",
      ]);
    case "ambiguous":
      return withSignOff([
        "Maaf, ada beberapa kendaraan di pesan pengingat tadi 🙏",
        "Mohon sebutkan nomor urutnya, misalnya *1 SUDAH* atau *2 TUNDA*.",
      ]);
    case "unknown":
      return withSignOff([
        "Maaf, saya belum memahami pesan tersebut 🙏",
        "",
        "Saya adalah asisten otomatis, jadi hanya bisa memproses perintah berikut:",
        "• *SUDAH* / *TUNDA* — balas pesan pengingat",
        "• *STATUS* — jatuh tempo terdekat",
        "• *BANTUAN* — daftar lengkap perintah",
        "",
        "Untuk mengubah data kendaraan, silakan buka aplikasi GarasiKita di web.",
      ]);
    case "no_active":
      return withSignOff([
        "Saat ini tidak ada pengingat yang menunggu balasan 👍",
        "",
        "Perintah SUDAH dan TUNDA dipakai untuk membalas pesan pengingat yang saya kirim. Balas *STATUS* untuk melihat jatuh tempo terdekat.",
      ]);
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
// terdekat, sudah diurutkan pemanggil. `today` (YYYY-MM-DD) menambah sisa hari.
export function buildStatusReply(
  items: readonly StatusReplyItem[],
  today?: string,
): string {
  if (items.length === 0) {
    return withSignOff([
      "Belum ada jatuh tempo yang tercatat di garasi kamu.",
      "Tambahkan kendaraan lewat aplikasi GarasiKita di web, nanti saya yang mengingatkan 😊",
    ]);
  }

  const lines = ["📋 *Jatuh tempo terdekat:*", ""];
  items.forEach((item, index) => {
    const when = today ? ` (${relativeDays(item.dueDate, today)})` : "";
    lines.push(
      `${index + 1}. *${item.label}*: ${itemKindLabel(item)} ${formatDisplayDate(item.dueDate)}${when}`,
    );
  });
  lines.push("", "Saya akan mengirim pengingat otomatis menjelang tanggal-tanggal di atas.");
  return withSignOff(lines);
}

// Daftar perintah BANTUAN (PRD bagian 6.6).
export function buildHelpReply(): string {
  return withSignOff([
    "Halo! Saya asisten pengingat pajak, STNK, dan servis kendaraan 🚗",
    "",
    "*Membalas pesan pengingat:*",
    "• *1 SUDAH* — tandai item nomor 1 sudah dibayar/diservis",
    "• *1 TUNDA* — ingatkan lagi besok",
    "• *BATAL* — batalkan SUDAH terakhir (maks. 10 menit)",
    "",
    "*Informasi & pengaturan:*",
    "• *STATUS* — 3 jatuh tempo terdekat",
    "• *STOP* — hentikan pengingat WhatsApp",
    "• *MULAI* — aktifkan lagi pengingat WhatsApp",
    "• *BANTUAN* — tampilkan pesan ini",
    "",
    "Pengingat dikirim pukul 08:00 WIB, 30, 7, dan 1 hari sebelum jatuh tempo. Untuk menambah atau mengubah kendaraan, gunakan aplikasi GarasiKita di web.",
  ]);
}
