// Normalisasi plat nomor Indonesia sesuai ARCHITECTURE.md bagian 8:
// huruf besar, buang spasi dan tanda hubung, valid bila cocok
// `^[A-Z]{1,2}\d{1,4}[A-Z]{0,3}$`.
export function normalizePlate(input: string): string | null {
  const normalized = input.toUpperCase().replace(/[\s-]/g, "");
  return /^[A-Z]{1,2}\d{1,4}[A-Z]{0,3}$/.test(normalized) ? normalized : null;
}

// Format plat untuk tampilan: "L1234AB" -> "L 1234 AB".
// Input dinormalisasi lebih dulu; bila tidak valid, dikembalikan apa adanya.
export function formatPlate(input: string): string {
  const normalized = normalizePlate(input);
  if (normalized === null) {
    return input;
  }

  const parts = normalized.match(/^([A-Z]{1,2})(\d{1,4})([A-Z]{0,3})$/);
  if (!parts) {
    return input;
  }

  return [parts[1], parts[2], parts[3]].filter(Boolean).join(" ");
}
