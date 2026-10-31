import Link from "next/link";

import { Avatar } from "@/components/app/avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface MemberSummaryItem {
  user_id: string;
  display_name: string;
  role: string;
  wa_verified: boolean;
}

// Ringkasan anggota keluarga pada dasbor (DESIGN.md bagian 6.2).
export function MembersSummary({
  garageId,
  members,
  isOwner,
}: {
  garageId: string;
  members: readonly MemberSummaryItem[];
  isOwner: boolean;
}) {
  return (
    <section className="bg-card shadow-elev-1 rounded-2xl border p-4 sm:p-6">
      <h2 className="headline-sm">Anggota keluarga</h2>

      <ul className="mt-2 divide-y">
        {members.map((member) => (
          <li key={member.user_id} className="flex items-center gap-3 py-2.5">
            <Avatar name={member.display_name} />
            <div className="min-w-0 flex-1">
              <p className="body-md truncate font-semibold">
                {member.display_name}
              </p>
              <p className="body-sm text-muted-foreground">
                {member.role === "owner" ? "Owner" : "Member"}
              </p>
            </div>
            <span
              className={cn(
                "body-sm shrink-0",
                member.wa_verified
                  ? "text-[#065f46] font-semibold"
                  : "text-muted-foreground",
              )}
            >
              {member.wa_verified ? "WA terverifikasi" : "Belum"}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button asChild variant="outline" className="h-11">
          <Link href={`/garages/${garageId}/members`}>Kelola anggota</Link>
        </Button>
        {isOwner ? (
          <Button
            asChild
            className="h-11 text-white"
            style={{ background: "#006c4a" }}
          >
            <Link href={`/garages/${garageId}/members#undang`}>Undang</Link>
          </Button>
        ) : null}
      </div>
    </section>
  );
}
