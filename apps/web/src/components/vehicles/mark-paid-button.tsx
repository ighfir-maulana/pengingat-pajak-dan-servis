"use client";

import { formatDateId, shiftDue, type DueKind } from "@garage/shared";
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
import { markPaid } from "@/lib/actions/vehicles";

// Tombol sekunder per DueRow dengan konfirmasi (DESIGN.md bagian 6.3).
export function MarkPaidButton({
  garageId,
  vehicleId,
  kind,
  dueDate,
  shiftsTax = false,
}: {
  garageId: string;
  vehicleId: string;
  kind: DueKind;
  dueDate: string;
  shiftsTax?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const nextDue = shiftDue(dueDate, kind);

  async function handleConfirm() {
    setBusy(true);
    const result = await markPaid({ garageId, vehicleId, kind });
    setBusy(false);
    setOpen(false);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success("Jatuh tempo diperbarui");
    router.refresh();
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="outline" size="sm" className="h-11" disabled={busy}>
          Tandai sudah dibayar
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Tandai sudah dibayar?</AlertDialogTitle>
          <AlertDialogDescription>
            Jatuh tempo akan digeser ke {formatDateId(nextDue)}.
            {shiftsTax
              ? " Pajak tahunan juga ikut bergeser satu tahun."
              : ""}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Batal</AlertDialogCancel>
          <AlertDialogAction disabled={busy} onClick={handleConfirm}>
            Tandai
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
