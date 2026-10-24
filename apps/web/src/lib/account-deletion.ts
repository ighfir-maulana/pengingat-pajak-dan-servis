import type { Database } from "@garage/shared";
import type { SupabaseClient } from "@supabase/supabase-js";

export type DeleteAccountResult = { ok: true } | { ok: false; error: string };

// Menghapus akun beserta data pribadinya (T8.2).
// - Garasi yang masih dimiliki harus ditransfer/dihapus lebih dulu.
// - Pesan masuk dan pemetaan LID tidak punya FK ke profil, jadi dihapus
//   berdasarkan hash nomor.
// - Penghapusan auth user memicu cascade profil: membership, pengingat,
//   outbox, kode verifikasi, dan consent. Referensi di data garasi
//   (created_by/actor/used_by) dilepas menjadi null lewat migrasi 0006.
export async function deleteAccountData(
  admin: SupabaseClient<Database>,
  userId: string,
  phoneHash: string | null,
): Promise<DeleteAccountResult> {
  const { count, error: garageError } = await admin
    .from("garages")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", userId);

  if (garageError) {
    return { ok: false, error: "Gagal memeriksa garasi. Coba lagi." };
  }

  if ((count ?? 0) > 0) {
    return {
      ok: false,
      error:
        "Kamu masih Owner garasi. Transfer kepemilikan atau hapus garasi dulu.",
    };
  }

  if (phoneHash) {
    const { error: inboundError } = await admin
      .from("inbound_messages")
      .delete()
      .eq("sender_hash", phoneHash);
    if (inboundError) {
      return { ok: false, error: "Gagal menghapus pesan masuk. Coba lagi." };
    }

    const { error: identityError } = await admin
      .from("wa_identities")
      .delete()
      .eq("phone_hash", phoneHash);
    if (identityError) {
      return {
        ok: false,
        error: "Gagal menghapus pemetaan nomor. Coba lagi.",
      };
    }
  }

  const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
  if (deleteError) {
    return { ok: false, error: "Gagal menghapus akun. Coba lagi." };
  }

  return { ok: true };
}

export function isDeleteConfirmation(value: string): boolean {
  return value.trim() === "HAPUS";
}
