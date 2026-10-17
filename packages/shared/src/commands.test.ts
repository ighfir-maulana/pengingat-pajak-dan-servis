import { describe, expect, it } from "vitest";

import { parseCommand, type CommandName } from "./commands";

const COMMAND_CASES: ReadonlyArray<readonly [string, CommandName]> = [
  ["sudah", "sudah"],
  ["udah", "sudah"],
  ["done", "sudah"],
  ["selesai", "sudah"],
  ["tunda", "tunda"],
  ["nanti", "tunda"],
  ["besok", "tunda"],
  ["batal", "batal"],
  ["status", "status"],
  ["stop", "stop"],
  ["berhenti", "stop"],
  ["mulai", "mulai"],
  ["bantuan", "bantuan"],
  ["help", "bantuan"],
  ["menu", "bantuan"],
];

describe("parseCommand", () => {
  describe("verifikasi", () => {
    it("mem-parse verif dengan kode 6 karakter", () => {
      expect(parseCommand("verif abc123")).toEqual({
        kind: "verif",
        code: "abc123",
      });
    });

    it("menormalkan huruf besar pada verif", () => {
      expect(parseCommand("VERIF ABC123")).toEqual({
        kind: "verif",
        code: "abc123",
      });
    });

    it("menerima tanda baca di sekitar verif", () => {
      expect(parseCommand("Verif: ABC123!")).toEqual({
        kind: "verif",
        code: "abc123",
      });
    });

    it("menolak kode yang bukan 6 karakter", () => {
      expect(parseCommand("verif abc")).toEqual({ kind: "unknown" });
      expect(parseCommand("verif abc1234")).toEqual({ kind: "unknown" });
    });

    it("menolak verif dengan nomor di depan", () => {
      expect(parseCommand("2 verif abc123")).toEqual({ kind: "unknown" });
    });
  });

  describe("sinonim perintah", () => {
    it.each(COMMAND_CASES)("memetakan %s menjadi %s", (input, expectedKind) => {
      expect(parseCommand(input)).toEqual({
        kind: expectedKind,
        index: null,
      });
    });
  });

  describe("normalisasi", () => {
    it("mengabaikan perbedaan huruf besar/kecil", () => {
      expect(parseCommand("SUDAH")).toEqual({ kind: "sudah", index: null });
      expect(parseCommand("SuDaH")).toEqual({ kind: "sudah", index: null });
    });

    it("membuang tanda baca", () => {
      expect(parseCommand("sudah!")).toEqual({ kind: "sudah", index: null });
      expect(parseCommand("sudah.")).toEqual({ kind: "sudah", index: null });
      expect(parseCommand("sudah???")).toEqual({ kind: "sudah", index: null });
      expect(parseCommand("su.dah")).toEqual({ kind: "sudah", index: null });
    });

    it("merapikan spasi berlebih", () => {
      expect(parseCommand("  2   sudah  ")).toEqual({
        kind: "sudah",
        index: 2,
      });
    });
  });

  describe("nomor di depan", () => {
    it("mengambil nomor item", () => {
      expect(parseCommand("2 sudah")).toEqual({ kind: "sudah", index: 2 });
      expect(parseCommand("3. tunda")).toEqual({ kind: "tunda", index: 3 });
      expect(parseCommand("10 batal")).toEqual({ kind: "batal", index: 10 });
    });

    it("index null bila tanpa nomor", () => {
      expect(parseCommand("status")).toEqual({ kind: "status", index: null });
    });
  });

  describe("teks tidak dikenal", () => {
    it("mengembalikan unknown untuk teks di luar tata bahasa", () => {
      expect(parseCommand("halo")).toEqual({ kind: "unknown" });
      expect(parseCommand("")).toEqual({ kind: "unknown" });
      expect(parseCommand("123")).toEqual({ kind: "unknown" });
      expect(parseCommand("2")).toEqual({ kind: "unknown" });
      expect(parseCommand("sudah tunda")).toEqual({ kind: "unknown" });
      expect(parseCommand("SUDAH, terima kasih")).toEqual({ kind: "unknown" });
    });
  });
});
