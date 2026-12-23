import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { BackLink } from "@/components/app/back-link";
import { PageHeader } from "@/components/app/page-header";
import { VehicleForm } from "@/components/vehicles/vehicle-form";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Tambah kendaraan · GarasiKita" };

export default async function NewVehiclePage({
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

  // RLS menyembunyikan garasi yang bukan milik pengguna.
  const { data: garage, error: garageError } = await supabase
    .from("garages")
    .select("id")
    .eq("id", id)
    .maybeSingle();

  if (garageError) {
    throw new Error("gagal memuat garasi");
  }

  if (!garage) {
    redirect("/unauthorized");
  }

  return (
    <div className="mx-auto max-w-4xl space-y-3">
      <BackLink href={`/garages/${garage.id}`} label="Semua kendaraan" />
      <PageHeader
        as="h2"
        title="Tambah kendaraan"
        description="Tanggal jatuh tempo dipakai untuk menghitung pengingat."
      />
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_20rem]">
        <div className="bg-card shadow-elev-1 rounded-[1.25rem] border p-5 sm:p-6">
          <VehicleForm garageId={garage.id} />
        </div>
        <aside className="dotted-dark rounded-[1.25rem] p-5 text-white lg:sticky lg:top-20">
          <h3 className="text-base font-extrabold">Kapan kamu diingatkan</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {[
              ["H-30", "Sebulan sebelum jatuh tempo"],
              ["H-7", "Seminggu sebelumnya"],
              ["H-1", "Sehari sebelumnya"],
            ].map(([tag, text]) => (
              <li key={tag} className="flex items-center gap-3">
                <span className="bg-brand text-brand-foreground min-w-11 rounded-md px-1 py-0.5 text-center text-xs font-extrabold">
                  {tag}
                </span>
                <span className="text-on-dark">{text}</span>
              </li>
            ))}
          </ul>
          <p className="text-on-dark mt-3 text-sm">
            Itu untuk pajak dan STNK. Servis rutin diingatkan H-14 dan H-1;
            pilih di formulir ini atau tambahkan nanti dari halaman kendaraan.
          </p>
          <p className="text-on-dark mt-4 border-t border-slate-700 pt-3 text-sm leading-relaxed">
            Plat dan nama pemilik disimpan terenkripsi. Setelah dibayar, tandai
            lunas dan tanggal berikutnya bergeser otomatis.
          </p>
        </aside>
      </div>
    </div>
  );
}
