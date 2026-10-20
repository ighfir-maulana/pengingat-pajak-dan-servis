import { z } from "zod";

export const garageFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama wajib diisi.")
    .max(40, "Nama maksimal 40 karakter."),
});

export type GarageFormInput = z.infer<typeof garageFormSchema>;
