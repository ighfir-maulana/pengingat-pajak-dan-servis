import "server-only";

import { createClient } from "@supabase/supabase-js";

import type { Database } from "@garage/shared";

// Client service role (melewati RLS). Hanya boleh diimpor dari kode server:
// route handler cron, fungsi admin, dan server action yang sudah memeriksa
// sesi pengguna lebih dulu. Impor dari komponen klien akan gagal saat build.
export function createAdminClient() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
}
