import { NextResponse } from "next/server";

import { decrypt } from "@/lib/crypto";
import { consumeRateLimit } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function safeDecrypt(value: string | null, aad: string): string | null {
  if (!value) {
    return null;
  }
  try {
    return decrypt(value, aad);
  } catch {
    return null;
  }
}

// Hak akses dan portabilitas data (UU PDP Pasal 7 & 13, GDPR Pasal 15 & 20):
// pengguna mengunduh salinan data pribadinya dalam format JSON. Data dibaca
// dengan sesi pengguna sendiri sehingga RLS membatasi ke garasi miliknya;
// hanya tabel internal (pengingat, persetujuan) yang dibaca lewat admin
// dengan filter user_id.
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi berakhir." }, { status: 401 });
  }

  const admin = createAdminClient();
  if (!(await consumeRateLimit(admin, "dataExport", user.id))) {
    return NextResponse.json(
      { error: "Terlalu sering. Coba lagi dalam 1 jam." },
      { status: 429 },
    );
  }

  const [profileRes, membersRes, consentsRes, remindersRes] =
    await Promise.all([
      supabase
        .from("profiles")
        .select(
          "display_name, nomor_wa_enc, wa_verified_at, wa_opt_out, email_reminders, timezone, created_at",
        )
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("garage_members")
        .select("garage_id, role, joined_at")
        .eq("user_id", user.id),
      admin
        .from("consents")
        .select("kind, accepted_at")
        .eq("user_id", user.id),
      admin
        .from("reminders")
        .select("vehicle_id, kind, offset_days, due_date, status, created_at")
        .eq("user_id", user.id),
    ]);

  const garageIds = (membersRes.data ?? []).map((m) => m.garage_id);
  const [garagesRes, vehiclesRes] = await Promise.all([
    garageIds.length
      ? supabase.from("garages").select("id, name, created_at").in("id", garageIds)
      : Promise.resolve({ data: [] }),
    garageIds.length
      ? supabase
          .from("vehicles")
          .select(
            "id, garage_id, kind, label, plat_enc, owner_name_enc, tax_1y_due, stnk_5y_due, active, created_at, updated_at",
          )
          .in("garage_id", garageIds)
      : Promise.resolve({ data: [] }),
  ]);

  const vehicleIds = (vehiclesRes.data ?? []).map((v) => v.id);
  const [taxRes, serviceRes] = await Promise.all([
    vehicleIds.length
      ? supabase
          .from("tax_events")
          .select("vehicle_id, kind, old_due, new_due, source, actor_user_id, created_at, undone_at")
          .in("vehicle_id", vehicleIds)
      : Promise.resolve({ data: [] }),
    vehicleIds.length
      ? supabase
          .from("service_items")
          .select("id, vehicle_id, name, interval_months, last_done, next_due")
          .in("vehicle_id", vehicleIds)
      : Promise.resolve({ data: [] }),
  ]);

  const profile = profileRes.data;
  const body = {
    exported_at: new Date().toISOString(),
    note: "Salinan data pribadi Anda di GarasiKita. Simpan file ini dengan aman.",
    account: {
      email: user.email ?? null,
      created_at: user.created_at,
      display_name: profile?.display_name ?? null,
      whatsapp_number: safeDecrypt(profile?.nomor_wa_enc ?? null, "profiles.nomor_wa"),
      whatsapp_verified_at: profile?.wa_verified_at ?? null,
      whatsapp_opt_out: profile?.wa_opt_out ?? null,
      email_reminders: profile?.email_reminders ?? null,
      timezone: profile?.timezone ?? null,
    },
    consents: consentsRes.data ?? [],
    garages: (garagesRes.data ?? []).map((garage) => ({
      ...garage,
      role: membersRes.data?.find((m) => m.garage_id === garage.id)?.role ?? null,
    })),
    vehicles: (vehiclesRes.data ?? []).map(({ plat_enc, owner_name_enc, ...rest }) => ({
      ...rest,
      plate: safeDecrypt(plat_enc, "vehicles.plat"),
      owner_name: safeDecrypt(owner_name_enc, "vehicles.owner_name"),
    })),
    tax_history: taxRes.data ?? [],
    service_items: serviceRes.data ?? [],
    reminders: remindersRes.data ?? [],
  };

  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="garasikita-data-${date}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
