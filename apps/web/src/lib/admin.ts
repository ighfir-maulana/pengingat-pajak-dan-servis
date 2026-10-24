// Pemeriksaan akses halaman admin (T8.4). Email dibandingkan tanpa
// memperhatikan huruf besar/kecil; bila ADMIN_EMAIL kosong, tidak ada admin.
export function isAdminEmail(
  userEmail: string | null | undefined,
  adminEmail: string | null | undefined,
): boolean {
  if (!userEmail || !adminEmail) {
    return false;
  }
  return userEmail.trim().toLowerCase() === adminEmail.trim().toLowerCase();
}
