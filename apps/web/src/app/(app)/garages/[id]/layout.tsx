import { notFound, redirect } from "next/navigation";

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

  const { data: garage } = await supabase
    .from("garages")
    .select("id, name")
    .eq("id", id)
    .maybeSingle();

  // RLS menyembunyikan garasi yang bukan milik pengguna, jadi ini juga 404.
  if (!garage) {
    notFound();
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">{garage.name}</h1>
      <GarageTabs garageId={garage.id} />
      {children}
    </div>
  );
}
