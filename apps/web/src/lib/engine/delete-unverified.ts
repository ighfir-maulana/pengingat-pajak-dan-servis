import type { Database } from "@garage/shared";
import type { SupabaseClient } from "@supabase/supabase-js";

const DAY_MS = 24 * 60 * 60 * 1000;

// Akun belum terverifikasi > 24 jam dihapus agar tidak menghabiskan slot kuota
// (T4.6). Dipakai housekeeping cron.
export async function deleteUnverifiedUsers(
  admin: SupabaseClient<Database>,
  now: Date = new Date(),
): Promise<number> {
  const cutoff = new Date(now.getTime() - DAY_MS);
  const { data, error } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (error) {
    throw error;
  }

  let deleted = 0;
  for (const user of data.users) {
    if (
      !user.email_confirmed_at &&
      new Date(user.created_at) < cutoff
    ) {
      const { error: deleteError } = await admin.auth.admin.deleteUser(
        user.id,
      );
      if (!deleteError) {
        deleted += 1;
      }
    }
  }

  return deleted;
}
