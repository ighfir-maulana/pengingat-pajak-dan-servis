import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { WaStatusBanner } from "@/components/app/wa-status-banner";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dasbor garasi · Garasi Keluarga" };

export default async function GarageDashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("wa_verified_at")
    .eq("id", user.id)
    .maybeSingle();

  const waVerified = profile?.wa_verified_at != null;

  return (
    <div className="space-y-6">
      {waVerified ? null : <WaStatusBanner />}
      <p className="text-muted-foreground text-sm">
        Daftar kendaraan akan tampil di sini.
      </p>
    </div>
  );
}
