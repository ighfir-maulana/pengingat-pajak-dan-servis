import { describe, expect, it } from "vitest";

import { safeNextPath } from "./safe-next";

describe("safeNextPath", () => {
  it("mengembalikan null bila kosong", () => {
    expect(safeNextPath(undefined)).toBeNull();
    expect(safeNextPath(null)).toBeNull();
    expect(safeNextPath("")).toBeNull();
  });

  it("menolak tujuan absolut dan protocol-relative", () => {
    expect(safeNextPath("https://evil.com")).toBeNull();
    expect(safeNextPath("//evil.com")).toBeNull();
    expect(safeNextPath("/\\evil.com")).toBeNull();
    expect(safeNextPath("/garages\\..\\evil")).toBeNull();
  });

  it("menolak karakter kontrol yang dibuang browser", () => {
    expect(safeNextPath("/\t/evil.example")).toBeNull();
    expect(safeNextPath("/\n/evil.example")).toBeNull();
    expect(safeNextPath("/\r/evil.example")).toBeNull();
    expect(safeNextPath("/ /evil.example")).toBeNull();
  });

  it("menerima path internal", () => {
    expect(safeNextPath("/garages")).toBe("/garages");
    expect(safeNextPath("/invite/token-123")).toBe("/invite/token-123");
    expect(safeNextPath("/garages/abc?tab=1")).toBe("/garages/abc?tab=1");
  });
});
