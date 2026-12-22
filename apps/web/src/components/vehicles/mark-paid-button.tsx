"use client";

import { formatDateId, shiftDue, type DueKind } from "@garage/shared";
import { Check } from "lucide-react";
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
import { Button, buttonVariants } from "@/components/ui/button";
import { markPaid } from "@/lib/actions/vehicles";
import { cn } from "@/lib/utils";

// Tombol sekunder per DueRow dengan konfirmasi (DESIGN.md bagian 6.3).
export function MarkPaidButton({
  garageId,
  vehicleId,
  kind,
  dueDate,
  taxDue,
  tone = "outline",
}: {
  garageId: string;
  vehicleId: string;
  kind: DueKind;
  dueDate: string;
  taxDue?: string;
  /** `dark` untuk tombol penuh di atas kartu krem (kartu fokus). */
  tone?: "outline" | "dark";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const nextDue = shiftDue(dueDate, kind);
  // PRD 6.6: pajak ikut bergeser bila tanggalnya sama dengan STNK.
  const nextTaxDue =
    kind === "stnk_5y" && taxDue === dueDate
      ? shiftDue(taxDue, "tax_1y")
      : null;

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
        <Button
          variant={tone === "dark" ? "success" : "successOutline"}
          size="sm"
          className={tone === "dark" ? "h-auto min-h-11 max-w-full whitespace-normal font-extrabold" : "h-auto min-h-11 max-w-full whitespace-normal"}
          disabled={busy}
        >
          <Check aria-hidden />
          Tandai sudah dibayar
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Tandai sudah dibayar?</AlertDialogTitle>
          <AlertDialogDescription>
            {nextTaxDue
              ? `STNK digeser ke ${formatDateId(nextDue)}. Pajak tahunan yang tanggalnya sama ikut digeser ke ${formatDateId(nextTaxDue)}.`
              : `Jatuh tempo akan digeser ke ${formatDateId(nextDue)}.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Batal</AlertDialogCancel>
          <AlertDialogAction
            className={cn(buttonVariants({ variant: "success" }))}
            disabled={busy}
            onClick={handleConfirm}
          >
            Tandai
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
