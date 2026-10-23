import { describe, expect, it } from "vitest";

import { decideFailure } from "./retry";

describe("decideFailure", () => {
  it("percobaan 1 dan 2 tetap pending dengan jeda 5 dan 15 menit", () => {
    expect(decideFailure(1, "whatsapp")).toEqual({
      status: "pending",
      delayMs: 300_000,
    });
    expect(decideFailure(2, "whatsapp")).toEqual({
      status: "pending",
      delayMs: 900_000,
    });
  });

  it("percobaan ke-3 gagal: WhatsApp failed, email dead", () => {
    expect(decideFailure(3, "whatsapp")).toEqual({
      status: "failed",
      delayMs: null,
    });
    expect(decideFailure(3, "email")).toEqual({
      status: "dead",
      delayMs: null,
    });
  });

  it("menghormati opsi tes", () => {
    expect(
      decideFailure(1, "whatsapp", {
        maxAttempts: 2,
        retryDelaysMs: [1000],
      }),
    ).toEqual({ status: "pending", delayMs: 1000 });
    expect(
      decideFailure(2, "whatsapp", {
        maxAttempts: 2,
        retryDelaysMs: [1000],
      }),
    ).toEqual({ status: "failed", delayMs: null });
  });
});
