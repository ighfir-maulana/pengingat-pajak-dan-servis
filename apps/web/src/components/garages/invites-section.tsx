"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { CopyField } from "@/components/app/copy-field";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { createInvite, revokeInvite } from "@/lib/actions/invites";
import { cn } from "@/lib/utils";

export interface ActiveInvite {
  id: string;
  expiresAtLabel: string;
}

// Bagian "Undang anggota" (DESIGN.md bagian 6.6). Hanya dirender untuk Owner.
export function InvitesSection({
  garageId,
  invites,
}: {
  garageId: string;
  invites: ActiveInvite[];
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [created, setCreated] = useState<{ id: string; link: string } | null>(
    null,
  );

  async function handleCreate() {
    setCreating(true);
    const result = await createInvite({ garageId });
    setCreating(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    // Link penuh dibentuk di klien; token mentah tidak pernah disimpan.
    setCreated({
      id: result.id,
      link: `${window.location.origin}/invite/${result.token}`,
    });
    toast.success("Link undangan dibuat");
    router.refresh();
  }

  async function handleRevoke(inviteId: string) {
    setRevokingId(inviteId);
    const result = await revokeInvite({ inviteId });
    setRevokingId(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    if (created?.id === inviteId) {
      setCreated(null);
    }
    toast.success("Undangan dicabut");
    router.refresh();
  }

  return (
    <section id="undang" className="scroll-mt-20 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Undang anggota</h2>
        <Button size="sm" onClick={handleCreate} disabled={creating}>
          {creating ? "Membuat..." : "Buat link undangan"}
        </Button>
      </div>
      <p className="text-muted-foreground text-sm">
        Berlaku 48 jam, sekali pakai.
      </p>

      {created ? (
        <div className="space-y-1">
          <CopyField value={created.link} label="Link undangan" />
          <p className="text-muted-foreground text-sm">
            Link hanya ditampilkan sekali. Salin dan bagikan sekarang.
          </p>
        </div>
      ) : null}

      {invites.length > 0 ? (
        <ul className="divide-y rounded-lg border">
          {invites.map((invite) => (
            <li
              key={invite.id}
              className="flex items-center justify-between gap-2 px-4 py-2.5"
            >
              <span className="text-sm">
                Berlaku sampai {invite.expiresAtLabel}
              </span>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    disabled={revokingId === invite.id}
                  >
                    {revokingId === invite.id ? "Mencabut..." : "Cabut"}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Cabut undangan ini?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Link undangan tidak bisa dipakai lagi.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Batal</AlertDialogCancel>
                    <AlertDialogAction
                      className={cn(buttonVariants({ variant: "destructive" }))}
                      onClick={() => handleRevoke(invite.id)}
                    >
                      Cabut
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground text-sm">
          Belum ada undangan aktif.
        </p>
      )}
    </section>
  );
}
