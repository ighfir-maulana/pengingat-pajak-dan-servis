import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import type { Database } from "@garage/shared";

// Helper untuk middleware (dipakai apps/web/src/middleware.ts):
// menyegarkan sesi Supabase dan meneruskan cookie yang diperbarui.
export async function updateSession(
  request: NextRequest,
): Promise<{ response: NextResponse; user: User | null }> {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  // Jangan menyisipkan logika antara createServerClient dan auth.getUser();
  // keduanya bertanggung jawab menyegarkan sesi. Tanpa sesi, user = null.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { response, user };
}
