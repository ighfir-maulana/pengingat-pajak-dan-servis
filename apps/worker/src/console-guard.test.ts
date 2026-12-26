import { inspect } from "node:util";

import { describe, expect, it } from "vitest";

import { guardConsole } from "./console-guard";

function createTarget() {
  const lines: unknown[][] = [];
  const write = (...args: unknown[]) => {
    lines.push(args);
  };
  return {
    lines,
    target: { log: write, info: write, warn: write, error: write, debug: write },
  };
}

describe("guardConsole", () => {
  it("tidak mencetak kunci sesi dari metode apa pun", () => {
    const { lines, target } = createTarget();
    guardConsole(target);
    const session = {
      currentRatchet: { privKey: Buffer.from("kunci-rahasia") },
    };

    target.log("Closing session:", session);
    target.info("Closing session:", session);
    target.warn("Session already closed", session);
    target.error(session);
    target.debug(Buffer.from("kunci-rahasia"));

    expect(lines).toHaveLength(5);
    expect(lines[1]).toEqual(["Closing session:", "[disembunyikan]"]);
    expect(inspect(lines, { depth: null })).not.toMatch(/privKey|Buffer/);
  });

  it("tetap mencetak teks biasa seperti QR", () => {
    const { lines, target } = createTarget();
    guardConsole(target);
    target.log("baris QR");
    target.error("Konfigurasi worker tidak valid:", 1);
    expect(lines).toEqual([
      ["baris QR"],
      ["Konfigurasi worker tidak valid:", 1],
    ]);
  });
});
