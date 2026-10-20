"use server";

import { createClient } from "@/lib/supabase/server";
import { garageFormSchema } from "@/lib/validators/garage";

export type CreateGarageResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

// create_garage() adalah fungsi security definer yang hanya diberikan ke
// authenticated; ia membuat garasi + baris garage_members role owner.
export async function createGarage(input: {
  name: string;
}): Promise<CreateGarageResult> {
  const parsed = garageFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Nama tidak valid.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };
  }

  const { data, error } = await supabase.rpc("create_garage", {
    p_name: parsed.data.name,
  });

  if (error || !data) {
    return { ok: false, error: "Gagal membuat garasi. Coba lagi." };
  }

  return { ok: true, id: data };
}
