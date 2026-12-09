import { ChevronRight, House } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/app/empty-state";
import { WaStatusBanner } from "@/components/app/wa-status-banner";
import { CreateGarageButton } from "@/components/garages/create-garage-dialog";
import { createClient } from "@/lib/supabase/server";


export const metadata: Metadata = { title: "Garasi · GarasiKita" };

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
        <div className="space-y-6">
          <PageHeader
            title="Garasi kamu"
            description={`${list.length} garasi. Pilih satu untuk membuka dasbornya.`}
            actions={<CreateGarageButton />}
          />

          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((garage) => (
              <li key={garage.id}>
                <Link
                  href={`/garages/${garage.id}`}
                  className="group bg-card shadow-elev-1 hover:border-primary/30 flex items-center justify-between gap-3 rounded-[1.125rem] border px-5 py-4 transition-all hover:-translate-y-0.5 hover:shadow-elev-2"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="bg-primary text-brand flex size-10 shrink-0 items-center justify-center rounded-xl shadow-sm"
                    >
                      <House className="size-5" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold">
                        {garage.name}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        Dibuat{" "}
                        {new Date(garage.created_at).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                  </div>
                  <ChevronRight
                    className="size-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
