import { addDays, format, parseISO } from "date-fns";
import { describe, expect, it } from "vitest";

import {
  buildHelpReply,
  buildReminderEmail,
  buildReminderMessage,
  buildReply,
  buildStatusReply,
  orderReminderItems,
  type ReminderItem,
} from "./messages";

const TODAY = "2026-10-17";

function dueIn(days: number): string {
  return format(addDays(parseISO(TODAY), days), "yyyy-MM-dd");
}

const oneItem: ReminderItem[] = [
  {
    label: "Beat Ibu",
    plat: "L1234AB",
    kind: "tax_1y",
    dueDate: dueIn(7),
    garageName: "Rumah Budi",
  },
];

const manyItemsSameGarage: ReminderItem[] = [
  {
    label: "Beat Ibu",
    plat: "L1234AB",
    kind: "tax_1y",
    dueDate: dueIn(7),
    garageName: "Rumah Budi",
  },
  {
    label: "Avanza",
    plat: "N5678CD",
    kind: "stnk_5y",
    dueDate: dueIn(30),
    garageName: "Rumah Budi",
  },
  {
    label: "Vario",
    plat: "B9012EF",
    kind: "tax_1y",
    dueDate: dueIn(1),
    garageName: "Rumah Budi",
  },
];

const manyItemsMultiGarage: ReminderItem[] = [
  {
    label: "Beat Ibu",
    plat: "L1234AB",
    kind: "tax_1y",
    dueDate: dueIn(7),
    garageName: "Rumah Budi",
  },
  {
    label: "Avanza",
    plat: "N5678CD",
    kind: "stnk_5y",
    dueDate: dueIn(30),
    garageName: "Rumah Ibu",
  },
  {
    label: "Vario",
    plat: "B9012EF",
    kind: "tax_1y",
    dueDate: dueIn(1),
    garageName: "Rumah Budi",
  },
];

describe("buildReminderMessage", () => {
  it("snapshot satu item", () => {
    expect(
      buildReminderMessage({ recipientName: "Budi", items: oneItem, today: TODAY }),
    ).toMatchSnapshot();
  });
  it("snapshot banyak item satu garasi", () => {
    expect(
      buildReminderMessage({
        today: TODAY,
        recipientName: "Budi",
        items: manyItemsSameGarage,
      }),
    ).toMatchSnapshot();
  });

  it("snapshot banyak item lintas garasi (dikelompokkan)", () => {
    expect(
      buildReminderMessage({
        today: TODAY,
        recipientName: "Budi",
        items: manyItemsMultiGarage,
      }),
    ).toMatchSnapshot();
  });

  it("mengurutkan item dari jatuh tempo terdekat", () => {
    const message = buildReminderMessage({
      today: TODAY,
      recipientName: "Budi",
      items: manyItemsSameGarage,
    });
    expect(message.indexOf("1. Vario")).toBeLessThan(
      message.indexOf("2. Beat Ibu"),
    );
    expect(message.indexOf("2. Beat Ibu")).toBeLessThan(
      message.indexOf("3. Avanza"),
    );
  });

  it("mengelompokkan item per garasi bila lintas garasi", () => {
    const message = buildReminderMessage({
      today: TODAY,
      recipientName: "Budi",
      items: manyItemsMultiGarage,
    });
    expect(message).toContain("pengingat pajak dan STNK kendaraan:");
    expect(message).toContain("Rumah Budi:");
    expect(message).toContain("Rumah Ibu:");
    // Kelompok dengan jatuh tempo terdekat tampil lebih dulu.
    expect(message.indexOf("Rumah Budi:")).toBeLessThan(
      message.indexOf("Rumah Ibu:"),
    );
  });

  it("memformat tanggal dd MMM yyyy locale id", () => {
    const message = buildReminderMessage({
      today: TODAY,
      recipientName: "Budi",
      items: [
        {
          label: "Beat Ibu",
          plat: "L1234AB",
          kind: "tax_1y",
          dueDate: "2026-11-12",
          garageName: "Rumah Budi",
        },
      ],
    });
    expect(message).toContain("12 Nov 2026");
  });

  it("memformat plat dengan spasi", () => {
    const message = buildReminderMessage({
      today: TODAY,
      recipientName: "Budi",
      items: oneItem,
    });
    expect(message).toContain("(L 1234 AB)");
  });

  it("menghitung sisa hari dari tanggal hari ini", () => {
    const message = buildReminderMessage({
      today: TODAY,
      recipientName: "Budi",
      items: manyItemsSameGarage,
    });
    expect(message).toContain("(besok)");
    expect(message).toContain("(7 hari lagi)");
    expect(message).toContain("(30 hari lagi)");
  });

  it("menolak items kosong", () => {
    expect(() =>
      buildReminderMessage({ recipientName: "Budi", items: [], today: TODAY }),
    ).toThrow();
  });
});

describe("buildReminderEmail", () => {
  const ctx = {
    recipientName: "Budi",
    garageUrl: "https://app.example.com/garages/abc",
    reason: "wa_failed" as const,
    today: TODAY,
  };

  it("snapshot satu item", () => {
    expect(buildReminderEmail(oneItem, ctx)).toMatchSnapshot();
  });

  it("snapshot banyak item", () => {
    expect(buildReminderEmail(manyItemsSameGarage, ctx)).toMatchSnapshot();
  });

  it("subjek satu item menyebut label dan tanggal", () => {
    expect(buildReminderEmail(oneItem, ctx).subject).toBe(
      "Pengingat: pajak Beat Ibu jatuh tempo 24 Okt 2026",
    );
  });

  it("subjek banyak item menyebut jumlah dan tanggal terdekat", () => {
    expect(buildReminderEmail(manyItemsSameGarage, ctx).subject).toBe(
      "Pengingat: 3 jatuh tempo pajak dan STNK kendaraan, terdekat 18 Okt 2026",
    );
  });

  it("memakai alasan wa_failed", () => {
    expect(
      buildReminderEmail(oneItem, { ...ctx, reason: "wa_failed" }).text,
    ).toContain("Email ini dikirim karena pesan WhatsApp tidak terkirim.");
  });

  it("memakai alasan no_wa", () => {
    expect(
      buildReminderEmail(oneItem, { ...ctx, reason: "no_wa" }).text,
    ).toContain(
      "Email ini dikirim karena nomor WhatsApp kamu belum terverifikasi atau pengingat WhatsApp dihentikan.",
    );
  });

  it("menampilkan sisa hari pada item", () => {
    expect(buildReminderEmail(oneItem, ctx).text).toContain("(7 hari lagi)");
  });

  it("mengelompokkan item lintas garasi", () => {
    const email = buildReminderEmail(manyItemsMultiGarage, ctx);
    expect(email.text).toContain("Pengingat pajak dan STNK kendaraan:");
    expect(email.text).toContain("Rumah Budi:");
    expect(email.text).toContain("Rumah Ibu:");
    expect(email.text.indexOf("Rumah Budi:")).toBeLessThan(
      email.text.indexOf("Rumah Ibu:"),
    );
  });

  it("menolak items kosong", () => {
    expect(() => buildReminderEmail([], ctx)).toThrow();
  });
});

describe("buildReply", () => {
  it("verifikasi berhasil menjelaskan jadwal dan perintah", () => {
    const text = buildReply("verified");
    expect(text).toContain("terverifikasi");
    expect(text).toContain("08:00 WIB");
    expect(text).toContain("*STATUS*");
    expect(text).toContain("*STOP*");
    expect(text).toContain("Asisten GarasiKita");
  });

  it("SUDAH menyebut jatuh tempo berikutnya dan cara batal", () => {
    const text = buildReply("sudah", { label: "Beat Ibu", date: "2027-11-12" });
    expect(text).toContain("*Beat Ibu* sudah diperpanjang");
    expect(text).toContain("Jatuh tempo berikutnya: *12 Nov 2027*");
    expect(text).toContain("*BATAL* dalam 10 menit");
  });

  it("TUNDA", () => {
    expect(buildReply("tunda")).toContain("besok pukul 08:00 WIB");
  });

  it("BATAL menyebut tanggal lama", () => {
    const text = buildReply("batal", { label: "Beat Ibu", date: "2026-11-12" });
    expect(text).toContain("Pembatalan berhasil");
    expect(text).toContain("*Beat Ibu* sudah saya kembalikan ke *12 Nov 2026*");
  });

  it("STOP menjelaskan cara mengaktifkan lagi", () => {
    const text = buildReply("stop");
    expect(text).toContain("*hentikan*");
    expect(text).toContain("*MULAI*");
  });

  it("MULAI", () => {
    expect(buildReply("mulai")).toContain("*aktif kembali*");
  });

  it("ambigu meminta nomor urut", () => {
    expect(buildReply("ambiguous")).toContain("*1 SUDAH*");
  });

  it("tidak dikenal mengarahkan ke perintah yang tersedia", () => {
    const text = buildReply("unknown");
    expect(text).toContain("belum memahami");
    expect(text).toContain("*BANTUAN*");
  });

  it("tidak ada pengingat aktif", () => {
    expect(buildReply("no_active")).toContain(
      "tidak ada pengingat yang menunggu balasan",
    );
  });

  it("melempar bila SUDAH tanpa label/date", () => {
    expect(() => buildReply("sudah")).toThrow();
  });
});

describe("buildStatusReply", () => {
  it("membuat ringkasan bernomor tiga jatuh tempo dengan sisa hari", () => {
    const text = buildStatusReply(
      [
        { label: "Beat Ibu", kind: "tax_1y", dueDate: "2026-11-12" },
        { label: "Avanza", kind: "stnk_5y", dueDate: "2026-12-01" },
      ],
      "2026-11-11",
    );

    expect(text).toContain("1. *Beat Ibu*: pajak tahunan 12 Nov 2026 (besok)");
    expect(text).toContain(
      "2. *Avanza*: ganti STNK dan pelat 5 tahunan 01 Des 2026 (20 hari lagi)",
    );
  });

  it("menandai jatuh tempo yang sudah lewat", () => {
    const text = buildStatusReply(
      [{ label: "Beat", kind: "tax_1y", dueDate: "2026-11-10" }],
      "2026-11-12",
    );
    expect(text).toContain("(lewat 2 hari)");
  });

  it("menampilkan pesan bila belum ada jatuh tempo", () => {
    expect(buildStatusReply([])).toContain(
      "Belum ada jatuh tempo yang tercatat",
    );
  });
});

describe("buildHelpReply", () => {
  it("memuat semua perintah", () => {
    const text = buildHelpReply();
    for (const cmd of [
      "SUDAH",
      "TUNDA",
      "BATAL",
      "STATUS",
      "STOP",
      "MULAI",
      "BANTUAN",
    ]) {
      expect(text).toContain(cmd);
    }
  });
});

describe("orderReminderItems", () => {
  it("mengikuti urutan bernomor pesan (jatuh tempo terdekat dulu)", () => {
    const ordered = orderReminderItems(manyItemsSameGarage);
    expect(ordered.map((item) => item.label)).toEqual([
      "Vario",
      "Beat Ibu",
      "Avanza",
    ]);
  });

  it("mengelompokkan per garasi seperti pesan lintas garasi", () => {
    const ordered = orderReminderItems(manyItemsMultiGarage);
    expect(ordered.map((item) => item.label)).toEqual([
      "Vario",
      "Beat Ibu",
      "Avanza",
    ]);
  });

  it("mempertahankan field tambahan (mis. reminder_id)", () => {
    const withId = [{ ...oneItem[0], reminderId: "r1" }];
    expect(orderReminderItems(withId)[0].reminderId).toBe("r1");
  });
});

describe("pengingat servis", () => {
  const service = {
    label: "Beat Ibu",
    plat: "B1234XYZ",
    kind: "service" as const,
    serviceName: "Ganti oli mesin",
    dueDate: "2026-12-24",
    garageName: "Rumah",
  };

  it("pesan WA khusus servis memakai kata servis dan diservis", () => {
    const text = buildReminderMessage({
      today: "2026-12-10",
      recipientName: "Ani",
      items: [service],
    });
    expect(text).toContain("pengingat servis kendaraan garasi Rumah");
    expect(text).toContain("ganti oli mesin jatuh tempo 24 Des 2026 (14 hari lagi)");
    expect(text).toContain("bila sudah diservis");
  });

  it("campuran pajak dan servis", () => {
    const text = buildReminderMessage({
      today: "2026-12-10",
      recipientName: "Ani",
      items: [
        service,
        {
          ...service,
          kind: "tax_1y",
          serviceName: undefined,
          dueDate: "2026-12-30",
        },
      ],
    });
    expect(text).toContain("pengingat pajak dan servis kendaraan");
    expect(text).toContain("bila sudah dibayar atau diservis");
  });

  it("subjek email servis dan balasan sudah_servis", () => {
    const email = buildReminderEmail([service], {
      recipientName: "Ani",
      garageUrl: "https://x.test/garages",
      reason: "no_wa",
      today: "2026-12-10",
    });
    expect(email.subject).toBe(
      "Pengingat: ganti oli mesin Beat Ibu jatuh tempo 24 Des 2026",
    );
    expect(
      buildReply("sudah_servis", {
        label: "Ganti oli Beat Ibu",
        date: "2027-03-10",
      }),
    ).toContain("Servis berikutnya: *10 Mar 2027*");
  });
});

describe("buildStatusReply servis", () => {
  it("menampilkan nama servis bersama pajak", () => {
    const text = buildStatusReply([
      {
        label: "Beat Ibu",
        kind: "service",
        serviceName: "Ganti oli mesin",
        dueDate: "2026-12-24",
      },
      { label: "Avanza", kind: "tax_1y", dueDate: "2026-12-30" },
    ]);
    expect(text).toContain("1. *Beat Ibu*: ganti oli mesin 24 Des 2026");
    expect(text).toContain("2. *Avanza*: pajak tahunan 30 Des 2026");
  });
});

describe("kesesuaian dengan aturan terbaru", () => {
  const item = {
    label: "Avanza",
    plat: "B1234XYZ",
    kind: "stnk_5y" as const,
    dueDate: "2026-12-10",
    garageName: "Rumah",
  };
  const wa = (today: string) =>
    buildReminderMessage({ recipientName: "Ani", items: [item], today });

  it("sisa hari tetap benar setelah TUNDA atau catch-up", () => {
    expect(wa("2026-12-04")).toContain("(6 hari lagi)");
    expect(wa("2026-12-10")).toContain("(hari ini)");
    expect(wa("2026-12-11")).toContain("(lewat 1 hari)");
  });

  it("topik dan subjek menyebut STNK, bukan pajak", () => {
    expect(wa("2026-12-03")).toContain("pengingat STNK kendaraan garasi Rumah");
    const email = buildReminderEmail([item], {
      recipientName: "Ani",
      garageUrl: "https://x.test/garages",
      reason: "no_wa",
      today: "2026-12-09",
    });
    expect(email.subject).toBe(
      "Pengingat: ganti STNK dan pelat Avanza jatuh tempo 10 Des 2026",
    );
    expect(email.text).toContain("(besok)");
    expect(email.text).toContain("dimatikan di menu Pengaturan");
  });

  it("menggabungkan tiga topik", () => {
    const text = buildReminderMessage({
      recipientName: "Ani",
      today: "2026-12-03",
      items: [
        item,
        { ...item, kind: "tax_1y" },
        { ...item, kind: "service", serviceName: "Cek aki" },
      ],
    });
    expect(text).toContain("pengingat pajak, STNK, dan servis kendaraan");
  });

  it("jadwal servis H-14 disebut di verifikasi dan BANTUAN", () => {
    for (const text of [buildReply("verified"), buildHelpReply()]) {
      expect(text).toContain("Pajak dan STNK: 30, 7, dan 1 hari");
      expect(text).toContain("Servis: 14 dan 1 hari");
    }
  });

  it("SUDAH untuk STNK menyebut pajak yang ikut bergeser", () => {
    const text = buildReply("sudah", {
      label: "Avanza",
      date: "2031-12-10",
      paidKind: "stnk_5y",
      taxDate: "2027-12-10",
    });
    expect(text).toContain("STNK dan pelat *Avanza* sudah diperbarui");
    expect(text).toContain("Ganti STNK berikutnya: *10 Des 2031*");
    expect(text).toContain("Pajak tahunan berikutnya: *10 Des 2027*");
  });

  it("STATUS tidak menjanjikan pengingat untuk yang sudah lewat", () => {
    const text = buildStatusReply([item], "2026-12-12");
    expect(text).toContain("tidak diingatkan lagi");
    expect(text).not.toContain("Saya akan mengirim pengingat otomatis");
  });
});
