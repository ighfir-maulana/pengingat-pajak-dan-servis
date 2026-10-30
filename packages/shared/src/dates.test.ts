import { describe, expect, it } from "vitest";

import {
  applyPaidDue,
  daysUntil,
  formatDateId,
  formatShortDateId,
  shiftDue,
  statusFor,
  todayJakarta,
} from "./dates";

describe("todayJakarta", () => {
  it("23:30 UTC sudah hari berikutnya di WIB", () => {
    expect(todayJakarta(new Date("2026-10-17T23:30:00Z"))).toBe("2026-10-18");
  });

  it("tetap tanggal yang sama sesaat sebelum tengah malam WIB", () => {
    expect(todayJakarta(new Date("2026-10-17T16:59:00Z"))).toBe("2026-10-17");
  });

  it("berganti hari tepat tengah malam WIB", () => {
    expect(todayJakarta(new Date("2026-10-17T17:00:00Z"))).toBe("2026-10-18");
  });

  it("menyeberang pergantian tahun di WIB", () => {
    expect(todayJakarta(new Date("2026-12-31T17:00:00Z"))).toBe("2027-01-01");
  });

  it("default memakai waktu sekarang dalam format YYYY-MM-DD", () => {
    expect(todayJakarta()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("daysUntil", () => {
  it("menghitung selisih hari di masa depan", () => {
    expect(daysUntil("2026-10-18", "2026-10-17")).toBe(1);
  });

  it("mengembalikan 0 bila tanggal sama", () => {
    expect(daysUntil("2026-10-17", "2026-10-17")).toBe(0);
  });

  it("negatif bila sudah lewat", () => {
    expect(daysUntil("2026-10-16", "2026-10-17")).toBe(-1);
  });

  it("menghitung setahun penuh", () => {
    expect(daysUntil("2027-10-17", "2026-10-17")).toBe(365);
  });

  it("menghitung dengan hari kabisat", () => {
    expect(daysUntil("2028-03-01", "2028-02-28")).toBe(2);
  });
});

describe("statusFor", () => {
  it("terlambat untuk hari negatif", () => {
    expect(statusFor(-1)).toBe("terlambat");
    expect(statusFor(-10)).toBe("terlambat");
  });

  it("mendesak untuk 0-7 hari", () => {
    expect(statusFor(0)).toBe("mendesak");
    expect(statusFor(1)).toBe("mendesak");
    expect(statusFor(7)).toBe("mendesak");
  });

  it("segera untuk 8-30 hari", () => {
    expect(statusFor(8)).toBe("segera");
    expect(statusFor(30)).toBe("segera");
  });

  it("aman untuk lebih dari 30 hari", () => {
    expect(statusFor(31)).toBe("aman");
    expect(statusFor(137)).toBe("aman");
  });
});

describe("shiftDue", () => {
  it("menggeser pajak tahunan +1 tahun", () => {
    expect(shiftDue("2026-11-12", "tax_1y")).toBe("2027-11-12");
  });

  it("menggeser STNK 5 tahunan +5 tahun", () => {
    expect(shiftDue("2026-11-12", "stnk_5y")).toBe("2031-11-12");
  });

  it("menjaga akhir tahun saat +1 tahun", () => {
    expect(shiftDue("2026-12-31", "tax_1y")).toBe("2027-12-31");
  });

  it("aman untuk 29 Feb pada +1 tahun (tahun tujuan non-kabisat)", () => {
    expect(shiftDue("2028-02-29", "tax_1y")).toBe("2029-02-28");
  });

  it("aman untuk 29 Feb pada +5 tahun (tahun tujuan non-kabisat)", () => {
    expect(shiftDue("2028-02-29", "stnk_5y")).toBe("2033-02-28");
  });
});

describe("applyPaidDue", () => {
  it("menggeser pajak tahunan saja", () => {
    const result = applyPaidDue({
      kind: "tax_1y",
      taxDue: "2026-11-12",
      stnkDue: "2028-03-03",
    });

    expect(result.taxDue).toBe("2027-11-12");
    expect(result.stnkDue).toBe("2028-03-03");
    expect(result.changes).toEqual([
      { kind: "tax_1y", oldDue: "2026-11-12", newDue: "2027-11-12" },
    ]);
  });

  it("menggeser STNK 5 tahunan tanpa menyentuh pajak bila tanggal berbeda", () => {
    const result = applyPaidDue({
      kind: "stnk_5y",
      taxDue: "2026-11-12",
      stnkDue: "2027-03-03",
    });

    expect(result.taxDue).toBe("2026-11-12");
    expect(result.stnkDue).toBe("2032-03-03");
    expect(result.changes).toEqual([
      { kind: "stnk_5y", oldDue: "2027-03-03", newDue: "2032-03-03" },
    ]);
  });

  it("ikut menggeser pajak +1 tahun bila tanggal STNK sama", () => {
    const result = applyPaidDue({
      kind: "stnk_5y",
      taxDue: "2026-11-12",
      stnkDue: "2026-11-12",
    });

    expect(result.taxDue).toBe("2027-11-12");
    expect(result.stnkDue).toBe("2031-11-12");
    expect(result.changes).toHaveLength(2);
    expect(result.changes[0]).toMatchObject({
      kind: "stnk_5y",
      newDue: "2031-11-12",
    });
    expect(result.changes[1]).toMatchObject({
      kind: "tax_1y",
      newDue: "2027-11-12",
    });
  });

  it("tidak mengubah apa pun bila STNK belum diisi", () => {
    const result = applyPaidDue({
      kind: "stnk_5y",
      taxDue: "2026-11-12",
      stnkDue: null,
    });

    expect(result).toEqual({
      taxDue: "2026-11-12",
      stnkDue: null,
      changes: [],
    });
  });

  it("memakai aturan kabisat saat STNK dan pajak sama-sama 29 Feb", () => {
    const result = applyPaidDue({
      kind: "stnk_5y",
      taxDue: "2028-02-29",
      stnkDue: "2028-02-29",
    });

    expect(result.stnkDue).toBe("2033-02-28");
    expect(result.taxDue).toBe("2029-02-28");
  });
});

describe("formatDateId", () => {
  it("memformat tanggal dengan bulan Indonesia", () => {
    expect(formatDateId("2026-11-12T07:30:00.000Z")).toBe("12 Nov 2026");
  });

  it("memakai nama bulan Indonesia (Mei)", () => {
    expect(formatDateId("2026-05-01T03:00:00.000Z")).toBe("01 Mei 2026");
  });

  it("memakai zona Asia/Jakarta (dini hari UTC menjadi tanggal yang sama)", () => {
    expect(formatDateId("2026-11-12T23:30:00.000Z")).toBe("13 Nov 2026");
  });

  it("tanggal kalender tidak bergeser oleh zona waktu mesin", () => {
    expect(formatDateId("2026-11-12")).toBe("12 Nov 2026");
    expect(formatDateId("2026-01-01")).toBe("01 Jan 2026");
    expect(formatDateId("2026-12-31")).toBe("31 Des 2026");
  });
});

describe("formatShortDateId", () => {
  it("memformat tanggal ringkas untuk jadwal", () => {
    expect(formatShortDateId("2026-11-08")).toBe("08 Nov");
  });

  it("memakai nama bulan Indonesia", () => {
    expect(formatShortDateId("2026-05-01")).toBe("01 Mei");
  });
});
