import { normalizePhone } from "@garage/shared";
import { z } from "zod";

export const waPhoneSchema = z.object({
  phone: z
    .string()
    .trim()
    .min(1, "Nomor wajib diisi.")
    .refine((value) => normalizePhone(value) !== null, "Nomor tidak valid."),
});

export type WaPhoneInput = z.infer<typeof waPhoneSchema>;
