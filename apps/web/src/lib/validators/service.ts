import { todayJakarta } from "@garage/shared";
import { z } from "zod";

import { isValidDate } from "./date";

export const MAX_INITIAL_SERVICES = 12;

const INTERVAL_ERROR = "Interval harus 1-120 bulan.";

// Item servis yang diisi bersama formulir tambah kendaraan (PRD 6.10).
export const serviceDraftSchema = z.object({
  /** Kunci saran bawaan; null untuk servis buatan sendiri. */
  presetKey: z.string().max(40).nullable(),
  name: z
    .string()
    .trim()
    .min(1, "Nama servis wajib diisi.")
    .max(60, "Nama servis maksimal 60 karakter."),
  intervalMonths: z
    .number({ error: INTERVAL_ERROR })
    .int(INTERVAL_ERROR)
    .min(1, INTERVAL_ERROR)
    .max(120, INTERVAL_ERROR),
  lastDone: z
    .string()
    .min(1, "Tanggal servis terakhir wajib diisi.")
    .refine(
      (value) => value === "" || isValidDate(value),
      "Tanggal servis terakhir tidak valid.",
    )
    .refine(
      (value) => !isValidDate(value) || value <= todayJakarta(),
      "Tanggal servis terakhir tidak boleh di masa depan.",
    ),
});

export type ServiceDraft = z.infer<typeof serviceDraftSchema>;

// Nama servis unik per kendaraan tanpa membedakan huruf besar/kecil, sama
// dengan indeks service_items_vehicle_name.
export const serviceDraftListSchema = z
  .array(serviceDraftSchema)
  .max(MAX_INITIAL_SERVICES, `Maksimal ${MAX_INITIAL_SERVICES} servis.`)
  .superRefine((items, ctx) => {
    const seen = new Set<string>();
    items.forEach((item, index) => {
      const key = item.name.trim().toLowerCase();
      if (key && seen.has(key)) {
        ctx.addIssue({
          code: "custom",
          path: [index, "name"],
          message: "Servis dengan nama ini sudah ada.",
        });
      }
      seen.add(key);
    });
  });
