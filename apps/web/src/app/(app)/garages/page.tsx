import { House } from "lucide-react";
import type { Metadata } from "next";

import { EmptyState } from "@/components/app/empty-state";
import { WaStatusBanner } from "@/components/app/wa-status-banner";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Garasi · Garasi Keluarga" };

export default async function GaragesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let waVerified = false;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("wa_verified_at")
      .eq("id", user.id)
      .maybeSingle();
    waVerified = profile?.wa_verified_at != null;
  }

  return (
    <div className="space-y-6">
      {waVerified ? null : <WaStatusBanner />}
      <EmptyState
        icon={House}
        title="Belum ada garasi"
        description="Buat garasi pertama untuk mulai mengingatkan pajak kendaraan."
        action={<Button>Buat garasi</Button>}
      />
    </div>
  );
}
