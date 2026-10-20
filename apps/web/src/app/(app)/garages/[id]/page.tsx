import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { WaStatusBanner } from "@/components/app/wa-status-banner";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dasbor garasi · Garasi Keluarga" };

export default async function GarageDashboardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: garage }, { data: profile }] = await Promise.all([
    supabase.from("garages").select("id, name").eq("id", id).maybeSingle(),
    supabase
      .from("profiles")
      .select("wa_verified_at")
      .eq("id", user.id)
      .maybeSingle(),
  ]);

  // RLS menyembunyikan garasi yang bukan milik pengguna, jadi ini juga 404.
  if (!garage) {
    notFound();
  }

  const waVerified = profile?.wa_verified_at != null;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          {garage.name}
        </h1>
        <p className="text-muted-foreground text-sm">Dasbor garasi.</p>
      </div>
      {waVerified ? null : <WaStatusBanner />}
      <p className="text-muted-foreground text-sm">
        Daftar kendaraan akan tampil di sini.
      </p>
    </div>
  );
}
