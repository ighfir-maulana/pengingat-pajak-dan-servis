import { ChevronRight, House } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { EmptyState } from "@/components/app/empty-state";
import { WaStatusBanner } from "@/components/app/wa-status-banner";
import { CreateGarageButton } from "@/components/garages/create-garage-dialog";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Garasi · Garasi Keluarga" };

export default async function GaragesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [
    { data: garages, error: garagesError },
    { data: profile, error: profileError },
  ] = await Promise.all([
    supabase
      .from("garages")
      .select("id, name, created_at")
      .order("created_at", { ascending: true }),
    supabase
      .from("profiles")
      .select("wa_verified_at")
      .eq("id", user.id)
      .maybeSingle(),
  ]);

  if (garagesError || profileError) {
    throw new Error("gagal memuat garasi");
  }

  // Satu garasi: langsung ke dasbornya (TASKS.md T4.1).
  if (garages && garages.length === 1) {
    redirect(`/garages/${garages[0].id}`);
  }

  const list = garages ?? [];
  const waVerified = profile?.wa_verified_at != null;

  return (
    <div className="space-y-6">
      {waVerified ? null : <WaStatusBanner />}
      {list.length === 0 ? (
        <EmptyState
          icon={House}
          title="Belum ada garasi"
          description="Buat garasi pertama untuk mulai mengingatkan pajak kendaraan."
          action={<CreateGarageButton />}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">Garasi</h1>
            <CreateGarageButton />
          </div>
          <ul className="space-y-2">
            {list.map((garage) => (
              <li key={garage.id}>
                <Link
                  href={`/garages/${garage.id}`}
                  className="bg-card hover:bg-accent flex items-center justify-between gap-2 rounded-lg border px-4 py-3 transition-colors"
                >
                  <span className="truncate font-medium">{garage.name}</span>
                  <ChevronRight className="text-muted-foreground size-4 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
