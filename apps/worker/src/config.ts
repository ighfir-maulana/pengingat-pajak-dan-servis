import type { ZodIssue } from "zod";

import { parseWorkerConfig } from "./config-schema";

function fail(issues: ZodIssue[]): never {
  console.error("Konfigurasi worker tidak valid:");
  for (const issue of issues) {
    console.error(
      `- ${issue.path.join(".") || "(root)"}: ${issue.message}`,
    );
  }
  process.exit(1);
}

const result = parseWorkerConfig(process.env);
if (!result.ok) {
  fail(result.issues);
}

export const config = result.config;
export type { SmtpConfig, WorkerConfig } from "./config-schema";
