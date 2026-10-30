import type { Database } from "@garage/shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import { consumeRateLimit, RATE_LIMITS } from "./rate-limit";

function fakeClient(result: {
  data: boolean | null;
  error: { message: string } | null;
}) {
  const calls: Array<{ fn: string; args: unknown }> = [];
  const client = {
    rpc: async (fn: string, args: unknown) => {
      calls.push({ fn, args });
      return result;
    },
  } as unknown as SupabaseClient<Database>;

  return { client, calls };
}

describe("consumeRateLimit", () => {
  it("memakai batas kode verifikasi 5 per jam", async () => {
    const { client, calls } = fakeClient({ data: true, error: null });

    expect(await consumeRateLimit(client, "waCode", "u1")).toBe(true);
    expect(calls).toEqual([
      {
        fn: "check_rate_limit",
        args: {
          p_action: "waCode",
          p_key: "u1",
          p_limit: 5,
          p_window_seconds: 3600,
        },
      },
    ]);
  });

  it("memakai batas login 10 per 15 menit", async () => {
    const { client, calls } = fakeClient({ data: false, error: null });

    expect(await consumeRateLimit(client, "login", "a@b.c")).toBe(false);
    expect(calls[0]?.args).toEqual({
      p_action: "login",
      p_key: "a@b.c",
      p_limit: 10,
      p_window_seconds: 900,
    });
  });

  it("memakai batas undangan 10 per jam", async () => {
    const { client, calls } = fakeClient({ data: true, error: null });

    expect(await consumeRateLimit(client, "invite", "u2")).toBe(true);
    expect(calls[0]?.args).toEqual({
      p_action: "invite",
      p_key: "u2",
      p_limit: 10,
      p_window_seconds: 3600,
    });
  });

  it("menolak bila limiter mengembalikan bukan true", async () => {
    const { client } = fakeClient({ data: null, error: null });
    expect(await consumeRateLimit(client, "login", "a@b.c")).toBe(false);
  });

  it("fail-open bila RPC bermasalah", async () => {
    const { client } = fakeClient({
      data: null,
      error: { message: "db down" },
    });
    expect(await consumeRateLimit(client, "waCode", "u1")).toBe(true);
  });

  it("batas kode verifikasi sesuai contoh tugas", () => {
    expect(RATE_LIMITS.waCode.limit).toBe(5);
    expect(RATE_LIMITS.waCode.windowSeconds).toBe(3600);
  });

  it("batas login per IP lebih longgar daripada per email", () => {
    expect(RATE_LIMITS.loginIp.limit).toBeGreaterThan(RATE_LIMITS.login.limit);
    expect(RATE_LIMITS.loginIp.windowSeconds).toBe(900);
  });
});
