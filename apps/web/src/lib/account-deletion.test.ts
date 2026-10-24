import type { Database } from "@garage/shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import { deleteAccountData, isDeleteConfirmation } from "./account-deletion";

function ownerAdmin(count: number): SupabaseClient<Database> {
  return {
    from: () => ({
      select: () => ({
        eq: async () => ({ count, error: null }),
      }),
    }),
  } as unknown as SupabaseClient<Database>;
}

describe("isDeleteConfirmation", () => {
  it("hanya menerima HAPUS huruf besar", () => {
    expect(isDeleteConfirmation("HAPUS")).toBe(true);
    expect(isDeleteConfirmation("  HAPUS ")).toBe(true);
    expect(isDeleteConfirmation("hapus")).toBe(false);
    expect(isDeleteConfirmation("HAPUS!")).toBe(false);
  });
});

describe("deleteAccountData", () => {
  it("menolak bila pengguna masih Owner garasi", async () => {
    const result = await deleteAccountData(ownerAdmin(1), "u1", null);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("Owner");
    }
  });
});
