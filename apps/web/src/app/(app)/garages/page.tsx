import type { Metadata } from "next";

export const metadata: Metadata = { title: "Garasi · Garasi Keluarga" };

export default function GaragesPage() {
  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-semibold tracking-tight">Garasi</h1>
      <p className="text-sm text-muted-foreground">
        Daftar garasi akan tampil di sini.
      </p>
    </div>
  );
}
