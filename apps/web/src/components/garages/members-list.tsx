"use client";

import { MoreHorizontal } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface GarageMember {
  user_id: string;
  display_name: string;
  role: string;
  wa_verified: boolean;
  joined_at: string;
}

// Daftar anggota sesuai DESIGN.md bagian 6.6. Menu kelola hanya dirender untuk
// Owner; aksinya (keluarkan, jadikan Owner) diaktifkan pada T4.5.
export function MembersList({
  members,
  currentUserId,
  isOwner,
}: {
  members: GarageMember[];
  currentUserId: string;
  isOwner: boolean;
}) {
  return (
    <ul className="divide-y rounded-lg border">
      {members.map((member) => {
        const initial =
          member.display_name.trim().charAt(0).toUpperCase() || "?";
        const isSelf = member.user_id === currentUserId;

        return (
          <li key={member.user_id} className="flex items-center gap-3 px-4 py-3">
            <span
              aria-hidden
              className="bg-muted flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-medium"
            >
              {initial}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {member.display_name}
                {isSelf ? (
                  <span className="text-muted-foreground"> (kamu)</span>
                ) : null}
              </p>
              <p className="text-muted-foreground text-xs">
                WhatsApp: {member.wa_verified ? "Terverifikasi" : "Belum"}
              </p>
            </div>
            <Badge variant="secondary">
              {member.role === "owner" ? "Owner" : "Member"}
            </Badge>
            {isOwner && !isSelf ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Kelola ${member.display_name}`}
                  >
                    <MoreHorizontal className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem disabled>Keluarkan</DropdownMenuItem>
                  {member.role !== "owner" ? (
                    <DropdownMenuItem disabled>Jadikan Owner</DropdownMenuItem>
                  ) : null}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
