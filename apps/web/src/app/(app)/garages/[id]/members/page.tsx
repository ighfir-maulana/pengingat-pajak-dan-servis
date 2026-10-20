import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { MembersList } from "@/components/garages/members-list";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Anggota · Garasi Keluarga" };

export default async function GarageMembersPage({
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

  const { data: members, error } = await supabase.rpc("garage_members_view", {
    p_garage_id: id,
  });

  // Fungsi menolak pengguna yang bukan anggota garasi.
  if (error || !members) {
    notFound();
  }

  const current = members.find((member) => member.user_id === user.id);
  if (!current) {
    notFound();
  }

  return (
    <MembersList
      members={members}
      currentUserId={user.id}
      isOwner={current.role === "owner"}
    />
  );
}
