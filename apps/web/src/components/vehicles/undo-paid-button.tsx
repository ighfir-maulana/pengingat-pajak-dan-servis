"use client";

import { Undo2 } from "lucide-react";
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { undoPaid } from "@/lib/actions/vehicles";

// Urungkan perubahan jatuh tempo terbaru, dengan konfirmasi.
export function UndoPaidButton({
  eventId,
  restoreLabel,
}: {
  eventId: string;
  /** Tanggal yang akan dikembalikan, sudah diformat. */
  restoreLabel: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleConfirm() {
    setBusy(true);
    const result = await undoPaid({ eventId });
    setBusy(false);
    setOpen(false);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Perubahan diurungkan");
    router.refresh();
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="outline" size="sm" className="h-9" disabled={busy}>
          <Undo2 className="size-4" aria-hidden />
          Urungkan
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Urungkan perubahan ini?</AlertDialogTitle>
          <AlertDialogDescription>
            Jatuh tempo dikembalikan ke {restoreLabel}. Riwayatnya tetap
            tercatat sebagai dibatalkan.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Batal</AlertDialogCancel>
          <AlertDialogAction disabled={busy} onClick={handleConfirm}>
            Urungkan
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
