import { z } from "zod";

export type AuthResult =
  | { ok: true; message?: string }
  | { ok: false; error: string };

export const registerSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Nama wajib diisi.")
    .max(40, "Nama maksimal 40 karakter."),
  email: z.string().trim().pipe(z.email("Email tidak valid.")),
  password: z.string().min(8, "Password minimal 8 karakter."),
  privacy: z.boolean().refine((value) => value === true, {
    message: "Kamu harus menyetujui kebijakan privasi.",
  }),
});

export const loginSchema = z.object({
  email: z.string().trim().pipe(z.email("Email tidak valid.")),
  password: z.string().min(1, "Password wajib diisi."),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
