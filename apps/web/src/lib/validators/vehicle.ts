import { normalizePlate } from "@garage/shared";
import { z } from "zod";

// Validasi tanggal kalender sungguhan (menolak 2026-02-31).
function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

export const vehicleFormSchema = z.object({
  kind: z.enum(["motor", "mobil"]),
  label: z
    .string()
    .trim()
    .min(1, "Label wajib diisi.")
    .max(40, "Label maksimal 40 karakter."),
  plat: z
    .string()
    .trim()
    .min(1, "Plat wajib diisi.")
    .refine(
      (value) => normalizePlate(value) !== null,
      "Plat tidak valid. Contoh: B 1234 XYZ.",
    ),
  ownerName: z
    .string()
    .trim()
    .max(40, "Nama pemilik maksimal 40 karakter."),
  taxDue: z
    .string()
    .min(1, "Tanggal pajak wajib diisi.")
    .refine(isValidDate, "Tanggal pajak tidak valid."),
  stnkDue: z
    .string()
    .refine(
      (value) => value === "" || isValidDate(value),
      "Tanggal STNK tidak valid.",
    ),
});

export type VehicleFormInput = z.infer<typeof vehicleFormSchema>;
