import { describe, expect, it } from "vitest";

import { parseSignupStatus } from "./signup-status";

describe("parseSignupStatus", () => {
  it("membaca baris dari PostgREST (array)", () => {
    expect(
      parseSignupStatus([{ used: 4, max: 30, open: true }]),
    ).toEqual({ used: 4, max: 30, open: true });
  });

  it("menerima objek tunggal", () => {
    expect(
      parseSignupStatus({ used: 0, max: 30, open: false }),
    ).toEqual({ used: 0, max: 30, open: false });
  });

  it("menolak data tidak lengkap", () => {
    expect(parseSignupStatus(null)).toBeNull();
    expect(parseSignupStatus([])).toBeNull();
    expect(parseSignupStatus({ used: 1 })).toBeNull();
    expect(
      parseSignupStatus({ used: 1, max: 30, open: "true" }),
    ).toBeNull();
  });
});
