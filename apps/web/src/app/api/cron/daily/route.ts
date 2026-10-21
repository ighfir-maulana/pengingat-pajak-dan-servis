import { timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import { generateReminders } from "@/lib/engine/generate-reminders";
import { runHousekeeping } from "@/lib/engine/housekeeping";

export const dynamic = "force-dynamic";

const BEARER_PREFIX = "Bearer ";

function isAuthorized(request: Request, secret: string): boolean {
  const header = request.headers.get("authorization") ?? "";
  if (!header.startsWith(BEARER_PREFIX)) {
    return false;
  }

  const provided = Buffer.from(header.slice(BEARER_PREFIX.length), "utf8");
  const expected = Buffer.from(secret, "utf8");
  if (provided.length !== expected.length) {
    return false;
  }

  return timingSafeEqual(provided, expected);
}

// Langkah 1, 9 ARCHITECTURE.md bagian 9.1.
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json(
      { ok: false, error: "Server belum dikonfigurasi." },
      { status: 500 },
    );
  }

  if (!isAuthorized(request, secret)) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 },
    );
  }

  try {
    const result = await generateReminders();
    await runHousekeeping();
    return NextResponse.json({ ok: true, created: result.created });
  } catch {
    // Jangan catat detail galat (bisa memuat data sensitif).
    return NextResponse.json(
      { ok: false, error: "Terjadi kesalahan. Coba lagi." },
      { status: 500 },
    );
  }
}
