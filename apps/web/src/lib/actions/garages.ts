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

export type MemberActionResult = { ok: true } | { ok: false; error: string };

// Anggota keluar sendiri. RLS hanya mengizinkan bukan-Owner (PRD 6.3).
export async function leaveGarage(input: {
  garageId: string;
}): Promise<MemberActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };
  }

  const { data: membership } = await supabase
    .from("garage_members")
    .select("role")
    .eq("garage_id", input.garageId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership) {
    return { ok: false, error: "Kamu bukan anggota garasi ini." };
  }
  if (membership.role === "owner") {
    return {
      ok: false,
      error: "Owner tidak dapat keluar sebelum mentransfer kepemilikan.",
    };
  }

  const { data: deleted, error } = await supabase
    .from("garage_members")
    .delete()
    .eq("garage_id", input.garageId)
    .eq("user_id", user.id)
    .select("user_id");

  if (error || !deleted || deleted.length === 0) {
    return { ok: false, error: "Gagal keluar dari garasi. Coba lagi." };
  }

  return { ok: true };
}

// Owner mengeluarkan anggota lain. RLS menolak baris Owner/sendiri.
export async function removeMember(input: {
  garageId: string;
  userId: string;
}): Promise<MemberActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };
  }

  const { data: membership } = await supabase
    .from("garage_members")
    .select("role")
    .eq("garage_id", input.garageId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (membership?.role !== "owner" || input.userId === user.id) {
    return { ok: false, error: "Hanya Owner yang dapat mengeluarkan anggota." };
  }

  const { data: deleted, error } = await supabase
    .from("garage_members")
    .delete()
    .eq("garage_id", input.garageId)
    .eq("user_id", input.userId)
    .select("user_id");

  if (error || !deleted || deleted.length === 0) {
    return { ok: false, error: "Gagal mengeluarkan anggota. Coba lagi." };
  }

  return { ok: true };
}

// Owner menghapus garasi beserta seluruh isinya (PRD 6.3). RLS
// garages_delete_owner menolak anggota biasa; pengecekan role di sini hanya
// untuk pesan galat yang ramah.
export async function deleteGarage(input: {
  garageId: string;
}): Promise<MemberActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };
  }

  const { data: membership } = await supabase
    .from("garage_members")
    .select("role")
    .eq("garage_id", input.garageId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership) {
    return { ok: false, error: "Kamu bukan anggota garasi ini." };
  }
  if (membership.role !== "owner") {
    return { ok: false, error: "Hanya Owner yang dapat menghapus garasi." };
  }

  const { data: deleted, error } = await supabase
    .from("garages")
    .delete()
    .eq("id", input.garageId)
    .select("id");

  if (error || !deleted || deleted.length === 0) {
    return { ok: false, error: "Gagal menghapus garasi. Coba lagi." };
  }

  return { ok: true };
}

// transfer_ownership() menukar role Owner lama menjadi Member.
export async function transferOwnership(input: {
  garageId: string;
  newOwnerId: string;
}): Promise<MemberActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };
  }

  if (input.newOwnerId === user.id) {
    return { ok: false, error: "Pilih anggota lain." };
  }

  const { error } = await supabase.rpc("transfer_ownership", {
    p_garage_id: input.garageId,
    p_new_owner: input.newOwnerId,
  });

  if (error) {
    if (error.message.includes("hanya owner")) {
      return {
        ok: false,
        error: "Hanya Owner yang dapat memindahkan kepemilikan.",
      };
    }
    if (error.message.includes("target bukan anggota")) {
      return {
        ok: false,
        error: "Anggota tersebut bukan bagian garasi ini.",
      };
    }
    return {
      ok: false,
      error: "Gagal memindahkan kepemilikan. Coba lagi.",
    };
  }

  return { ok: true };
}
