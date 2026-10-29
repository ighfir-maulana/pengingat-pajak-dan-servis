// Normalisasi plat nomor Indonesia sesuai ARCHITECTURE.md bagian 8:
// huruf besar, buang spasi dan tanda hubung, valid bila cocok
// `^[A-Z]{1,2}\d{1,4}[A-Z]{0,3}$`.
export function normalizePlate(input: string): string | null {
  const normalized = input.toUpperCase().replace(/[\s-]/g, "");
  return /^[A-Z]{1,2}\d{1,4}[A-Z]{0,3}$/.test(normalized) ? normalized : null;
}

// Masker input plat (DESIGN.md bagian 5.5): satu kolom, huruf besar, dikelompokkan
// langsung saat mengetik. Berbeda dari `formatPlate`, fungsi ini tidak menilai
// kevalidan sehingga input setengah jadi tetap tampil rapi ("b12" -> "B 12").
// Karakter di luar pola (maks. 2 huruf, 4 angka, 3 huruf) dibuang.
export function maskPlateInput(input: string): string {
  const cleaned = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  let prefix = "";
  let digits = "";
  let suffix = "";

  for (const char of cleaned) {
    const isDigit = char >= "0" && char <= "9";
    if (!isDigit && digits === "" && prefix.length < 2) {
      prefix += char;
    } else if (isDigit && suffix === "" && digits.length < 4) {
      digits += char;
    } else if (!isDigit && digits !== "" && suffix.length < 3) {
      suffix += char;
    }
  }

  return [prefix, digits, suffix].filter(Boolean).join(" ");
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
