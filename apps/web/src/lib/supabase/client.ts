import { createBrowserClient } from "@supabase/ssr";

import type { Database } from "@garage/shared";

// Client Supabase untuk komponen klien (browser). Hanya memakai kunci publik.
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
