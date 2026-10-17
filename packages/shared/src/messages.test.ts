import { describe, expect, it } from "vitest";

import {
  buildReminderEmail,
  buildReminderMessage,
  buildReply,
  type ReminderMessageItem,
} from "./messages";

const oneItem: ReminderMessageItem[] = [
  {
    label: "Beat Ibu",
    plat: "L1234AB",
    kind: "tax_1y",
    dueDate: "2026-11-12",
    offsetDays: 7,
  },
];

const manyItems: ReminderMessageItem[] = [
  {
    label: "Beat Ibu",
    plat: "L1234AB",
    kind: "tax_1y",
    dueDate: "2026-11-12",
    offsetDays: 7,
  },
  {
    label: "Avanza",
    plat: "N5678CD",
    kind: "stnk_5y",
    dueDate: "2026-12-03",
    offsetDays: 30,
  },
  {
    label: "Vario",
    plat: "B9012EF",
    kind: "tax_1y",
    dueDate: "2026-11-13",
    offsetDays: 1,
  },
];

describe("buildReminderMessage", () => {
  it("snapshot satu item", () => {
    expect(
      buildReminderMessage({
        recipientName: "Budi",
        garageName: "Rumah Budi",
        items: oneItem,
      }),
    ).toMatchSnapshot();
  });

  it("snapshot banyak item", () => {
    expect(
      buildReminderMessage({
        recipientName: "Budi",
        garageName: "Rumah Budi",
        items: manyItems,
      }),
    ).toMatchSnapshot();
  });

  it("memformat tanggal dd MMM yyyy locale id", () => {
    const message = buildReminderMessage({
      recipientName: "Budi",
      garageName: "Rumah Budi",
      items: oneItem,
    });
    expect(message).toContain("12 Nov 2026");
  });

  it("memformat plat dengan spasi", () => {
    const message = buildReminderMessage({
      recipientName: "Budi",
      garageName: "Rumah Budi",
      items: oneItem,
    });
    expect(message).toContain("(L 1234 AB)");
  });

  it("memakai label offset H-30/H-7/H-1", () => {
    const message = buildReminderMessage({
      recipientName: "Budi",
      garageName: "Rumah Budi",
      items: manyItems,
    });
    expect(message).toContain("(H-7)");
    expect(message).toContain("(H-30)");
    expect(message).toContain("(H-1)");
  });

  it("memberi nomor urut mulai dari 1", () => {
    const message = buildReminderMessage({
      recipientName: "Budi",
      garageName: "Rumah Budi",
      items: manyItems,
    });
    expect(message).toContain("1. Beat Ibu");
    expect(message).toContain("2. Avanza");
    expect(message).toContain("3. Vario");
  });
});

describe("buildReply", () => {
  it("verifikasi berhasil", () => {
    expect(buildReply("verified")).toBe(
      "Nomor kamu sudah terverifikasi. Pengingat dikirim pukul 08:00 WIB. Balas STOP kapan saja untuk berhenti.",
    );
  });

  it("SUDAH menyebut jatuh tempo berikutnya", () => {
    expect(buildReply("sudah", { label: "Beat Ibu", date: "2027-11-12" })).toBe(
      "Tercatat: Beat Ibu sudah diperpanjang. Jatuh tempo berikutnya 12 Nov 2027. Salah catat? Balas BATAL dalam 10 menit.",
    );
  });

  it("TUNDA", () => {
    expect(buildReply("tunda")).toBe(
      "Siap, saya ingatkan lagi besok pukul 08:00.",
    );
  });

  it("BATAL menyebut tanggal lama", () => {
    expect(
      buildReply("batal", { label: "Beat Ibu", date: "2026-11-12" }),
    ).toBe("Pembatalan berhasil. Jatuh tempo Beat Ibu kembali ke 12 Nov 2026.");
  });

  it("STOP", () => {
    expect(buildReply("stop")).toBe(
      "Pengingat WhatsApp dihentikan. Balas MULAI kapan saja untuk mengaktifkan lagi.",
    );
  });

  it("MULAI", () => {
    expect(buildReply("mulai")).toBe(
      "Pengingat WhatsApp aktif kembali.",
    );
  });

  it("ambigu", () => {
    expect(buildReply("ambiguous")).toBe(
      "Maksudnya kendaraan yang mana? Balas dengan nomor urut, misalnya 1 SUDAH.",
    );
  });

  it("tidak dikenal", () => {
    expect(buildReply("unknown")).toBe(
      "Maaf, saya belum paham. Ketik BANTUAN untuk melihat daftar perintah.",
    );
  });

  it("tidak ada pengingat aktif", () => {
    expect(buildReply("no_active")).toBe(
      "Tidak ada pengingat yang menunggu balasan saat ini.",
    );
  });

  it("melempar bila SUDAH tanpa label/date", () => {
    expect(() => buildReply("sudah")).toThrow();
  });
});

describe("buildReminderEmail", () => {
  it("menyusun subjek dan badan sesuai PRD", () => {
    const email = buildReminderEmail({
      recipientName: "Budi",
      garageUrl: "https://app.example.com/garages/abc",
      item: {
        label: "Beat Ibu",
        plat: "L1234AB",
        kind: "tax_1y",
        dueDate: "2026-11-12",
        daysLeft: 7,
      },
    });

    expect(email.subject).toBe(
      "Pengingat: pajak Beat Ibu jatuh tempo 12 Nov 2026",
    );
    expect(email.text).toBe(
      [
        "Halo Budi,",
        "",
        "Pajak tahunan untuk Beat Ibu (L 1234 AB) jatuh tempo pada 12 Nov 2026 (7 hari lagi).",
        "",
        "Buka garasi untuk menandai sudah dibayar atau mengubah tanggal: https://app.example.com/garages/abc",
        "",
        "Email ini dikirim karena pesan WhatsApp tidak terkirim.",
      ].join("\n"),
    );
  });

  it("memakai jenis STNK untuk stnk_5y", () => {
    const email = buildReminderEmail({
      recipientName: "Budi",
      garageUrl: "https://app.example.com/garages/abc",
      item: {
        label: "Avanza",
        plat: "N5678CD",
        kind: "stnk_5y",
        dueDate: "2026-12-03",
        daysLeft: 30,
      },
    });
    expect(email.text).toContain(
      "Pajak STNK 5 tahunan untuk Avanza (N 5678 CD) jatuh tempo pada 03 Des 2026 (30 hari lagi).",
    );
  });
});
