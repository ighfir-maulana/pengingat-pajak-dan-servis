// Normalisasi nomor telepon Indonesia sesuai ARCHITECTURE.md bagian 8:
// - buang semua karakter non-digit;
// - awalan `0` menjadi `62`; `62` tetap; tanda `+` ikut terbuang;
// - valid bila cocok `^628\d{8,12}$`, selain itu kembalikan null.
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");

  if (digits.length === 0) {
    return null;
  }

  const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;

  return /^628\d{8,12}$/.test(normalized) ? normalized : null;
}
