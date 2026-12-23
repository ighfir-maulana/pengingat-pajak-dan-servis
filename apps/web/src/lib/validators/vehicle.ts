import { normalizePlate } from "@garage/shared";
import { z } from "zod";

import { isValidDate } from "./date";
import { serviceDraftListSchema } from "./service";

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

// Tambah kendaraan boleh sekaligus membuat pengingat servis (PRD 6.10).
export const vehicleCreateSchema = vehicleFormSchema.extend({
  services: serviceDraftListSchema,
});

export type VehicleCreateInput = z.infer<typeof vehicleCreateSchema>;
