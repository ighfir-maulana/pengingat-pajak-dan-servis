import { redirect } from "next/navigation";

import { QuickActionTray } from "@/components/app/quick-action-tray";
import { GarageTabs } from "@/components/garages/garage-tabs";
import { createClient } from "@/lib/supabase/server";

export default async function GarageLayout({
  children,
  params,
}: {
  children: React.ReactNode;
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

  const { data: garage, error: garageError } = await supabase
    .from("garages")
    .select("id, name")
    .eq("id", id)
    .maybeSingle();

  // RLS menyembunyikan garasi yang bukan milik pengguna. Galat database
  // dibiarkan naik ke error boundary; garasi tak terlihat = tidak berwenang.
  if (garageError) {
    throw new Error("gagal memuat garasi");
  }

  if (!garage) {
    redirect("/unauthorized");
  }

  return (
    <div className="space-y-4 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-0">
      <h1 className="headline-lg md:headline-md text-primary">{garage.name}</h1>
      <GarageTabs garageId={garage.id} />
      {children}
      <QuickActionTray garageId={garage.id} />
    </div>
  );
}
