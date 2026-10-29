import { randomBytes } from "node:crypto";

import { describe, expect, it } from "vitest";

import { parseWorkerConfig } from "./config-schema";

function baseEnv(
  overrides: Record<string, string | undefined> = {},
): NodeJS.ProcessEnv {
  return {
    NODE_ENV: "development",
    SUPABASE_URL: "https://contoh.supabase.co",
    SUPABASE_SERVICE_ROLE_KEY: "service-role",
    ENC_KEY_V1: randomBytes(32).toString("base64"),
    ENC_KEY_CURRENT: "v1",
    HMAC_KEY: randomBytes(32).toString("base64"),
    APP_URL: "https://contoh.test",
    ADMIN_EMAIL: "admin@contoh.test",
    PORT: "8080",
    ...overrides,
  };
}

describe("parseWorkerConfig", () => {
  it("mengizinkan SMTP kosong di development", () => {
    const result = parseWorkerConfig(baseEnv());

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.config.smtp).toBeNull();
  });

  it("mewajibkan SMTP di produksi", () => {
    const result = parseWorkerConfig(baseEnv({ NODE_ENV: "production" }));

    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    const paths = result.issues.map((issue) => issue.path.join("."));
    expect(paths).toEqual(
      expect.arrayContaining([
        "SMTP_HOST",
        "SMTP_PORT",
        "SMTP_USER",
        "SMTP_PASS",
        "EMAIL_FROM",
      ]),
    );
  });

  it("menerima SMTP lengkap di produksi", () => {
    const result = parseWorkerConfig(
      baseEnv({
        NODE_ENV: "production",
        SMTP_HOST: "smtp.contoh.test",
        SMTP_PORT: "587",
        SMTP_USER: "user",
        SMTP_PASS: "rahasia",
        EMAIL_FROM: "pengingat@contoh.test",
      }),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.config.smtp).toEqual({
      host: "smtp.contoh.test",
      port: 587,
      user: "user",
      pass: "rahasia",
      from: "pengingat@contoh.test",
    });
  });

  it("menolak SMTP yang hanya terisi sebagian", () => {
    const result = parseWorkerConfig(
      baseEnv({ SMTP_HOST: "smtp.contoh.test" }),
    );

    expect(result.ok).toBe(false);
  });

  it("menolak jeda minimum yang lebih besar dari maksimum", () => {
    const result = parseWorkerConfig(
      baseEnv({ SEND_DELAY_MIN_SEC: "90", SEND_DELAY_MAX_SEC: "60" }),
    );

    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expect(result.issues[0]?.path).toEqual(["SEND_DELAY_MIN_SEC"]);
  });
});
