import type { Database } from "@garage/shared";
import type { SupabaseClient } from "@supabase/supabase-js";

// Batas laju aplikasi (T8.1).
export const RATE_LIMITS = {
  login: { limit: 10, windowSeconds: 15 * 60 },
  // Batas per alamat IP: melindungi dari percobaan banyak email dari satu
  // jaringan. Nilainya lebih longgar agar pengguna di balik NAT tidak terkunci.
  loginIp: { limit: 30, windowSeconds: 15 * 60 },
  waCode: { limit: 5, windowSeconds: 60 * 60 },
  invite: { limit: 10, windowSeconds: 60 * 60 },
  dataExport: { limit: 5, windowSeconds: 60 * 60 },
  resendVerification: { limit: 5, windowSeconds: 60 * 60 },
} as const;

export type RateLimitAction = keyof typeof RATE_LIMITS;

// true = boleh lanjut. Fail-open bila limiter bermasalah agar pengguna tidak
// terkunci; Supabase Auth tetap memiliki batas percobaannya sendiri.
export async function consumeRateLimit(
  supabase: SupabaseClient<Database>,
  action: RateLimitAction,
  key: string,
): Promise<boolean> {
  const config = RATE_LIMITS[action];
  const { data, error } = await supabase.rpc("check_rate_limit", {
    p_action: action,
    p_key: key,
    p_limit: config.limit,
    p_window_seconds: config.windowSeconds,
  });

  if (error) {
    return true;
  }

  return data === true;
}
