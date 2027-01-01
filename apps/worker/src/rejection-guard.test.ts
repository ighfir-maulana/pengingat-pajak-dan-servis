import { EventEmitter } from "node:events";

import { describe, expect, it, vi } from "vitest";

import { describeRejection, guardRejections } from "./rejection-guard";

describe("guardRejections", () => {
  it("melaporkan promise gagal yang tidak ditangani", () => {
    const source = new EventEmitter();
    const onRejection = vi.fn();
    guardRejections(onRejection, source);

    source.emit("unhandledRejection", new Error("Connection Closed"));

    expect(onRejection).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ reason: "Error: Connection Closed" }),
    );
  });
});

describe("describeRejection", () => {
  it("menyembunyikan nomor dan JID", () => {
    const { reason } = describeRejection(
      new Error("gagal ke 6281234567890@s.whatsapp.net dari 6281234567890"),
    );
    expect(reason).toBe("Error: gagal ke [alamat] dari [angka]");
  });

  it("menyebut berkas asal tanpa jalur lengkap", () => {
    const error = new Error("x");
    error.stack = "Error: x\n    at kirim (D:\\rahasia\\lib\\socket.js:12:5)";
    expect(describeRejection(error).at).toBe("socket.js:12");
  });

  it("tidak mencetak isi alasan yang bukan Error", () => {
    expect(describeRejection({ privKey: "rahasia" })).toEqual({
      reason: "bukan Error",
    });
  });
});
