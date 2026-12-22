"use client";

import { MoreHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  leaveGarage,
  removeMember,
  transferOwnership,
} from "@/lib/actions/garages";
import { cn } from "@/lib/utils";

export interface GarageMember {
  user_id: string;
  display_name: string;
  role: string;
  wa_verified: boolean;
  joined_at: string;
}

type PendingAction =
  | { kind: "remove"; member: GarageMember }
  | { kind: "transfer"; member: GarageMember };

// Daftar anggota sesuai DESIGN.md bagian 6.6. Menu kelola hanya untuk Owner;
// keluar hanya untuk Member (Owner harus transfer dulu, PRD 6.3).
export function MembersList({
  garageId,
  members,
  currentUserId,
  isOwner,
}: {
  garageId: string;
  members: GarageMember[];
  currentUserId: string;
  isOwner: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  function openAction(next: PendingAction) {
    setPending(next);
    setDialogOpen(true);
  }

  async function handleConfirm() {
    if (!pending) {
      return;
    }
    const { kind, member } = pending;
    setBusy(true);
    const result =
      kind === "remove"
        ? await removeMember({ garageId, userId: member.user_id })
        : await transferOwnership({ garageId, newOwnerId: member.user_id });
    setBusy(false);

    if (!result.ok) {
      setDialogOpen(false);
      setPending(null);
      toast.error(result.error);
      return;
    }

    toast.success(
      kind === "remove" ? "Anggota dikeluarkan" : "Kepemilikan dipindahkan",
    );
    setDialogOpen(false);
    setPending(null);
    router.refresh();
  }

  async function handleLeave() {
    setBusy(true);
    const result = await leaveGarage({ garageId });
    setBusy(false);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success("Kamu keluar dari garasi");
    setLeaveOpen(false);
    router.push("/garages");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <ul className="bg-card shadow-elev-1 divide-y overflow-hidden rounded-[1.125rem] border">
        {members.map((member) => {
          const initial =
            member.display_name.trim().charAt(0).toUpperCase() || "?";
          const isSelf = member.user_id === currentUserId;

          return (
            <li
              key={member.user_id}
              className="flex items-center gap-3 px-4 py-3"
            >
              <span
                aria-hidden
                className="bg-muted flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-medium"
              >
                {initial}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium">
                  <span className="min-w-0 wrap-anywhere">
                    {member.display_name}
                    {isSelf ? (
                      <span className="text-muted-foreground"> (kamu)</span>
                    ) : null}
                  </span>
                  <Badge variant="secondary">
                    {member.role === "owner" ? "Owner" : "Member"}
                  </Badge>
                </p>
                <p className="text-muted-foreground text-sm">
                  WhatsApp: {member.wa_verified ? "Terverifikasi" : "Belum"}
                </p>
              </div>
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
                    <DropdownMenuItem
                      className="text-destructive focus:text-destructive"
                      onSelect={() => openAction({ kind: "remove", member })}
                    >
                      Keluarkan
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() => openAction({ kind: "transfer", member })}
                    >
                      Jadikan Owner
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : null}
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-2">
        {isOwner ? (
          <p className="text-muted-foreground text-sm">
            Owner tidak dapat keluar sebelum mentransfer kepemilikan.
          </p>
        ) : (
          <Button
            variant="outline"
            className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setLeaveOpen(true)}
          >
            Keluar dari garasi
          </Button>
        )}
      </div>

      <AlertDialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pending?.kind === "transfer"
                ? "Jadikan Owner?"
                : "Keluarkan anggota?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pending?.kind === "transfer"
                ? `${pending.member.display_name} akan menjadi Owner. Kamu menjadi Member.`
                : `${pending?.member.display_name ?? "Anggota"} tidak akan bisa mengakses garasi ini lagi.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              className={
                pending?.kind === "remove"
                  ? cn(buttonVariants({ variant: "destructive" }))
                  : undefined
              }
              onClick={handleConfirm}
            >
              {pending?.kind === "transfer" ? "Jadikan Owner" : "Keluarkan"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={leaveOpen} onOpenChange={setLeaveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Keluar dari garasi?</AlertDialogTitle>
            <AlertDialogDescription>
              Kamu tidak akan bisa mengakses garasi ini lagi.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              className={cn(buttonVariants({ variant: "destructive" }))}
              onClick={handleLeave}
            >
              Keluar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
