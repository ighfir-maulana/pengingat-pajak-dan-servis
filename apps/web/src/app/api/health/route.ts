import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Health check ringan untuk web (ARCHITECTURE.md bagian 3). Tidak menyentuh
// database dan tidak membocorkan konfigurasi; cukup memastikan proses hidup.
export function GET() {
  return NextResponse.json({ ok: true });
}
