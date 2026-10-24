import { describe, expect, it } from "vitest";

import { isAdminEmail } from "./admin";

describe("isAdminEmail", () => {
  it("mencocokkan email tanpa memperhatikan huruf besar/kecil", () => {
    expect(isAdminEmail("Admin@Example.com", "admin@example.com")).toBe(true);
    expect(isAdminEmail(" admin@example.com ", "ADMIN@EXAMPLE.COM")).toBe(
      true,
    );
  });

  it("menolak pengguna lain", () => {
    expect(isAdminEmail("user@example.com", "admin@example.com")).toBe(
      false,
    );
  });

  it("menolak bila email pengguna atau ADMIN_EMAIL kosong", () => {
    expect(isAdminEmail(null, "admin@example.com")).toBe(false);
    expect(isAdminEmail("admin@example.com", undefined)).toBe(false);
    expect(isAdminEmail("", "")).toBe(false);
  });
});
