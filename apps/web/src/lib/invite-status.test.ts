import { describe, expect, it } from "vitest";

import { inviteStatus } from "./invite-status";

const now = new Date("2026-12-22T00:00:00Z");
const row = {
  used_at: null,
  revoked_at: null,
  expires_at: "2026-12-23T00:00:00Z",
};

describe("inviteStatus", () => {
  it("valid bila belum dipakai, dicabut, atau kedaluwarsa", () => {
    expect(inviteStatus(row, now)).toBe("valid");
  });

  it("mengenali undangan yang sudah dipakai atau dicabut", () => {
    const at = "2026-12-21T00:00:00Z";
    expect(inviteStatus({ ...row, used_at: at }, now)).toBe("used");
    expect(inviteStatus({ ...row, revoked_at: at }, now)).toBe("revoked");
  });

  it("kedaluwarsa tepat pada batas waktunya", () => {
    expect(inviteStatus({ ...row, expires_at: now.toISOString() }, now)).toBe(
      "expired",
    );
  });
});
