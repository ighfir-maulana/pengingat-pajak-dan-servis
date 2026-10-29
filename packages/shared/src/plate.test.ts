import { describe, expect, it } from "vitest";

import { formatPlate, maskPlateInput, normalizePlate } from "./plate";

describe("normalizePlate", () => {
  it("membiarkan plat valid apa adanya", () => {
    expect(normalizePlate("L1234AB")).toBe("L1234AB");
  });

  it("mengubah huruf kecil menjadi huruf besar", () => {
    expect(normalizePlate("l1234ab")).toBe("L1234AB");
  });

  it("membuang spasi", () => {
    expect(normalizePlate("L 1234 AB")).toBe("L1234AB");
  });

  it("membuang tanda hubung", () => {
    expect(normalizePlate("L-1234-AB")).toBe("L1234AB");
  });

  it("menerima plat dengan 1 huruf depan", () => {
    expect(normalizePlate("L1234AB")).toBe("L1234AB");
  });

  it("menerima plat dengan 3 huruf akhir", () => {
    expect(normalizePlate("B1234XYZ")).toBe("B1234XYZ");
  });

  it("menerima plat 2 huruf depan tanpa huruf akhir", () => {
    expect(normalizePlate("AB1234")).toBe("AB1234");
  });

  it("menerima plat tanpa huruf akhir", () => {
    expect(normalizePlate("L1234")).toBe("L1234");
  });

  it("menolak input tanpa huruf depan", () => {
    expect(normalizePlate("1234")).toBeNull();
  });

  it("menolak angka lebih dari 4 digit", () => {
    expect(normalizePlate("L12345AB")).toBeNull();
  });

  it("menolak huruf depan lebih dari 2", () => {
    expect(normalizePlate("LLL1234")).toBeNull();
  });

  it("menolak huruf akhir lebih dari 3", () => {
    expect(normalizePlate("L1234ABCD")).toBeNull();
  });

  it("menolak string kosong", () => {
    expect(normalizePlate("")).toBeNull();
  });

  it("menolak simbol lain", () => {
    expect(normalizePlate("L1234AB!")).toBeNull();
  });
});

describe("formatPlate", () => {
  it("memformat L1234AB menjadi L 1234 AB", () => {
    expect(formatPlate("L1234AB")).toBe("L 1234 AB");
  });

  it("memformat plat dengan 3 huruf akhir", () => {
    expect(formatPlate("B1234XYZ")).toBe("B 1234 XYZ");
  });

  it("memformat plat 2 huruf depan tanpa huruf akhir", () => {
    expect(formatPlate("AB1234")).toBe("AB 1234");
  });

  it("memformat plat tanpa huruf akhir", () => {
    expect(formatPlate("L1234")).toBe("L 1234");
  });

  it("menormalkan input kotor sebelum memformat", () => {
    expect(formatPlate("l 1234-ab")).toBe("L 1234 AB");
  });

  it("memformat angka 1 digit dan huruf akhir 1", () => {
    expect(formatPlate("L1A")).toBe("L 1 A");
  });
});

describe("maskPlateInput", () => {
  it("mengelompokkan sambil mengetik", () => {
    expect(maskPlateInput("B")).toBe("B");
    expect(maskPlateInput("B1")).toBe("B 1");
    expect(maskPlateInput("B123")).toBe("B 123");
    expect(maskPlateInput("B1234X")).toBe("B 1234 X");
    expect(maskPlateInput("B1234XYZ")).toBe("B 1234 XYZ");
  });

  it("menghapus karakter di luar huruf dan angka", () => {
    expect(maskPlateInput("b 1234-xyz")).toBe("B 1234 XYZ");
    expect(maskPlateInput("B.1234.XYZ")).toBe("B 1234 XYZ");
  });

  it("membatasi 2 huruf depan, 4 angka, dan 3 huruf akhir", () => {
    expect(maskPlateInput("AB1234")).toBe("AB 1234");
    expect(maskPlateInput("ABC1234")).toBe("AB 1234");
    expect(maskPlateInput("B12345")).toBe("B 1234");
    expect(maskPlateInput("B1234WXYZ")).toBe("B 1234 WXY");
  });

  it("mengembalikan string kosong untuk input kosong", () => {
    expect(maskPlateInput("")).toBe("");
    expect(maskPlateInput("   ")).toBe("");
  });
});
