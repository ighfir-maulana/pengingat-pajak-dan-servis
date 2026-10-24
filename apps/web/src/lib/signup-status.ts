export interface SignupStatus {
  used: number;
  max: number;
  open: boolean;
}

// RPC `signup_status()` mengembalikan satu baris (array saat lewat PostgREST).
export function parseSignupStatus(data: unknown): SignupStatus | null {
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") {
    return null;
  }

  const record = row as Record<string, unknown>;
  const used = Number(record.used);
  const max = Number(record.max);

  if (
    !Number.isFinite(used) ||
    !Number.isFinite(max) ||
    typeof record.open !== "boolean"
  ) {
    return null;
  }

  return { used, max, open: record.open };
}
