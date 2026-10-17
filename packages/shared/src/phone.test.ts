import { describe, expect, it } from "vitest";

import { normalizePhone } from "./phone";

describe("normalizePhone", () => {
  it("menormalkan 0812-3456-7890 menjadi 6281234567890", () => {
    expect(normalizePhone("0812-3456-7890")).toBe("6281234567890");
  });

  it("menormalkan +62 812 3456 7890 menjadi 6281234567890", () => {
    expect(normalizePhone("+62 812 3456 7890")).toBe("6281234567890");
  });

  it("membiarkan 62812... apa adanya", () => {
    expect(normalizePhone("6281234567890")).toBe("6281234567890");
  });

  it("mengubah awalan 0 menjadi 62", () => {
    expect(normalizePhone("081234567890")).toBe("6281234567890");
  });

  it("mengabaikan tanda +", () => {
    expect(normalizePhone("+6281234567890")).toBe("6281234567890");
  });

  it("membuang spasi, tanda hubung, dan tanda kurung", () => {
    expect(normalizePhone("(0812) 3456-7890")).toBe("6281234567890");
  });

  it("menerima batas bawah (8 digit setelah 628)", () => {
    expect(normalizePhone("62812345678")).toBe("62812345678");
  });

  it("menerima batas atas (12 digit setelah 628)", () => {
    expect(normalizePhone("628123456789012")).toBe("628123456789012");
  });

  it("menolak nomor terlalu pendek", () => {
    expect(normalizePhone("0812")).toBeNull();
  });

  it("menolak nomor terlalu panjang", () => {
    expect(normalizePhone("6281234567890123")).toBeNull();
  });

  it("menolak input berisi huruf", () => {
    expect(normalizePhone("abc")).toBeNull();
  });

  it("menolak nomor campur huruf yang setelah dibersihkan terlalu pendek", () => {
    expect(normalizePhone("0812abc")).toBeNull();
  });

  it("menolak string kosong", () => {
    expect(normalizePhone("")).toBeNull();
  });

  it("menolak telepon rumah (bukan 628)", () => {
    expect(normalizePhone("0215551234")).toBeNull();
  });

  it("menolak 62 saja", () => {
    expect(normalizePhone("62")).toBeNull();
  });
});
