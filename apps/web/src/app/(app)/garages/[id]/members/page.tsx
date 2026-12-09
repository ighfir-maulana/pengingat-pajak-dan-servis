import { formatDateId } from "@garage/shared";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { DeleteGarageSection } from "@/components/garages/delete-garage-section";
import { InvitesSection } from "@/components/garages/invites-section";
import { MembersList } from "@/components/garages/members-list";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Anggota · GarasiKita" };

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
    redirect("/unauthorized");
  }

  const current = members.find((member) => member.user_id === user.id);
  if (!current) {
    redirect("/unauthorized");
  }

  const isOwner = current.role === "owner";

  // Daftar undangan aktif hanya bisa dibaca Owner (RLS invites_select_owner).
  let activeInvites: Array<{ id: string; expiresAtLabel: string }> = [];
  if (isOwner) {
    const { data: inviteRows } = await supabase
      .from("invites")
      .select("id, expires_at")
      .eq("garage_id", id)
      .is("used_at", null)
      .is("revoked_at", null)
      .gt("expires_at", new Date().toISOString())
      .order("expires_at", { ascending: true });

    activeInvites = (inviteRows ?? []).map((invite) => ({
      id: invite.id,
      expiresAtLabel: formatDateId(invite.expires_at),
    }));
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p
          className="text-xs font-bold uppercase tracking-wider"
          style={{ color: "var(--ink-warm)" }}
        >
          Anggota Garasi
        </p>
        <h2 className="text-xl font-bold text-slate-900">Anggota &amp; Undangan</h2>
        <p className="text-sm text-slate-600">
          Kelola anggota garasi dan undangan yang aktif.
        </p>
      </div>
      <MembersList
        garageId={id}
        members={members}
        currentUserId={user.id}
        isOwner={isOwner}
      />
      {isOwner ? (
        <InvitesSection garageId={id} invites={activeInvites} />
      ) : null}
      {isOwner ? <DeleteGarageSection garageId={id} /> : null}
    </div>
  );
}
