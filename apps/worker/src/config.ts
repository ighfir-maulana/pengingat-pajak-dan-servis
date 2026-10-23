import { normalizePhone } from "@garage/shared";
import { z, type ZodIssue } from "zod";

function fail(issues: ZodIssue[]): never {
  console.error("Konfigurasi worker tidak valid:");
  for (const issue of issues) {
    console.error(
      `- ${issue.path.join(".") || "(root)"}: ${issue.message}`,
    );
  }
  process.exit(1);
}

// Kunci disimpan sebagai base64 dari 32 byte (ARCHITECTURE.md bagian 7).
const keySchema = z
  .string()
  .refine((value) => Buffer.from(value, "base64").length === 32, {
    message: "harus base64 dari 32 byte",
  });

const optionalInt = (fallback: number) =>
  z.preprocess(
    (value) =>
      value === "" || value === null || value === undefined
        ? undefined
        : value,
    z.coerce.number().int().positive().default(fallback),
  );

const envSchema = z
  .object({
    SUPABASE_URL: z.string().trim().pipe(z.url("URL tidak valid.")),
    SUPABASE_SERVICE_ROLE_KEY: z.string().min(1, "wajib diisi"),
    ENC_KEY_V1: keySchema,
    ENC_KEY_CURRENT: z.string().regex(/^v\d+$/, "contoh: v1"),
    HMAC_KEY: keySchema,
    APP_URL: z.string().trim().pipe(z.url("URL tidak valid.")),
    ADMIN_EMAIL: z.string().trim().pipe(z.email("email tidak valid.")),
    PORT: z.coerce.number().int().positive(),

    // Nomor bot untuk pairing code (opsional; alternatif QR).
    WA_PAIRING_PHONE: z
      .string()
      .trim()
      .optional()
      .refine(
        (value) => !value || normalizePhone(value) !== null,
        "nomor tidak valid (contoh 628...)",
      ),

    SEND_DELAY_MIN_SEC: optionalInt(30),
    SEND_DELAY_MAX_SEC: optionalInt(60),
    DAILY_SEND_CAP: optionalInt(100),

    // SMTP opsional sampai T7.5; divalidasi saat EmailProvider dibuat.
    SMTP_HOST: z.string().trim().optional(),
    SMTP_PORT: z.string().trim().optional(),
    SMTP_USER: z.string().trim().optional(),
    SMTP_PASS: z.string().trim().optional(),
    EMAIL_FROM: z.string().trim().optional(),
  })
  .superRefine((env, ctx) => {
    if (env.SEND_DELAY_MIN_SEC > env.SEND_DELAY_MAX_SEC) {
      ctx.addIssue({
        code: "custom",
        path: ["SEND_DELAY_MIN_SEC"],
        message: "tidak boleh lebih besar dari SEND_DELAY_MAX_SEC",
      });
    }
  });

export interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
}

const smtpSchema = z.object({
  host: z.string().trim().min(1, "wajib diisi"),
  port: z.coerce.number().int().positive(),
  user: z.string().trim().min(1, "wajib diisi"),
  pass: z.string().trim().min(1, "wajib diisi"),
  from: z.string().trim().min(1, "wajib diisi"),
});

function readSmtp(env: z.infer<typeof envSchema>): SmtpConfig | null {
  const values = [
    env.SMTP_HOST,
    env.SMTP_PORT,
    env.SMTP_USER,
    env.SMTP_PASS,
    env.EMAIL_FROM,
  ];
  if (values.every((value) => !value)) {
    return null;
  }

  const parsed = smtpSchema.safeParse({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
    from: env.EMAIL_FROM,
  });
  if (!parsed.success) {
    fail(parsed.error.issues);
  }

  return parsed.data;
}

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  fail(parsed.error.issues);
}

export const config = {
  ...parsed.data,
  smtp: readSmtp(parsed.data),
};

export type WorkerConfig = typeof config;
