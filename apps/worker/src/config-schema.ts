import { normalizePhone } from "@garage/shared";
import { z, type ZodIssue } from "zod";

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

const SMTP_KEYS = [
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_USER",
  "SMTP_PASS",
  "EMAIL_FROM",
] as const;

export const envSchema = z
  .object({
    NODE_ENV: z.string().trim().optional(),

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

    // Opsional di development; wajib di produksi karena email adalah cadangan
    // pengiriman WhatsApp (ARCHITECTURE.md bagian 4 dan 9.2).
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

    if (env.NODE_ENV === "production") {
      for (const key of SMTP_KEYS) {
        if (!env[key]) {
          ctx.addIssue({
            code: "custom",
            path: [key],
            message: "wajib diisi di produksi",
          });
        }
      }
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

type Env = z.infer<typeof envSchema>;

export type WorkerConfig = Env & { smtp: SmtpConfig | null };

export type ParseConfigResult =
  | { ok: true; config: WorkerConfig }
  | { ok: false; issues: ZodIssue[] };

function readSmtp(
  env: Env,
): { ok: true; config: SmtpConfig | null } | { ok: false; issues: ZodIssue[] } {
  const values = SMTP_KEYS.map((key) => env[key]);
  if (values.every((value) => !value)) {
    return { ok: true, config: null };
  }

  const parsed = smtpSchema.safeParse({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
    from: env.EMAIL_FROM,
  });
  if (!parsed.success) {
    return { ok: false, issues: parsed.error.issues };
  }

  return { ok: true, config: parsed.data };
}

export function parseWorkerConfig(env: NodeJS.ProcessEnv): ParseConfigResult {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    return { ok: false, issues: parsed.error.issues };
  }

  const smtp = readSmtp(parsed.data);
  if (!smtp.ok) {
    return { ok: false, issues: smtp.issues };
  }

  return { ok: true, config: { ...parsed.data, smtp: smtp.config } };
}
