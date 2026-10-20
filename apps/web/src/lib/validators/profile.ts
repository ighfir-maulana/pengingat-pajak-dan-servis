import { z } from "zod";

export const profileFormSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Nama wajib diisi.")
    .max(40, "Nama maksimal 40 karakter."),
});

export type ProfileFormInput = z.infer<typeof profileFormSchema>;

export type ActionResult = { ok: true } | { ok: false; error: string };
