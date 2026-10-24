import "server-only";

import type { Database } from "@garage/shared";
import type { SupabaseClient } from "@supabase/supabase-js";

import { createAdminClient } from "@/lib/supabase/admin";
import {
  parseSignupStatus,
  type SignupStatus,
} from "@/lib/signup-status";

const CACHE_TTL_MS = 60_000;

let cached: { at: number; value: SignupStatus } | null = null;

export async function fetchSignupStatus(
  admin: SupabaseClient<Database>,
): Promise<SignupStatus | null> {
  const { data, error } = await admin.rpc("signup_status");
  if (error) {
    return null;
  }
  return parseSignupStatus(data);
}

// Untuk pemeriksaan sebelum signUp: selalu segar.
export async function getSignupStatusFresh(): Promise<SignupStatus | null> {
  return fetchSignupStatus(createAdminClient());
}

// Halaman depan: cache 60 detik (per instance server).
export async function getSignupStatusCached(): Promise<SignupStatus | null> {
  const now = Date.now();
  if (cached && now - cached.at < CACHE_TTL_MS) {
    return cached.value;
  }

  const value = await getSignupStatusFresh();
  if (value) {
    cached = { at: now, value };
  }
  return value;
}
