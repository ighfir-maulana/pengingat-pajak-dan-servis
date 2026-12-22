"use client";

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
import { deleteGarage } from "@/lib/actions/garages";
import { cn } from "@/lib/utils";

// Hapus garasi (PRD 6.3). Hanya dirender untuk Owner; aksi destruktif selalu
// lewat AlertDialog (DESIGN.md bagian 5.1).
export function DeleteGarageSection({ garageId }: { garageId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleDelete() {
    setBusy(true);
    const result = await deleteGarage({ garageId });
    setBusy(false);

    if (!result.ok) {
      setOpen(false);
      toast.error(result.error);
      return;
    }

    toast.success("Garasi dihapus");
    setOpen(false);
    router.push("/garages");
    router.refresh();
  }

  return (
    <section className="space-y-3 border-t pt-6">
      <div className="space-y-1">
        <h2 className="text-destructive text-sm font-bold">Hapus garasi</h2>
        <p className="text-muted-foreground text-sm">
          Semua kendaraan, riwayat, dan undangan di garasi ini dihapus permanen.
          Anggota lain akan kehilangan akses.
        </p>
      </div>

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogTrigger asChild>
          <Button variant="destructiveOutline">Hapus garasi</Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus garasi ini?</AlertDialogTitle>
            <AlertDialogDescription>
              Semua kendaraan, riwayat, dan undangan di garasi ini akan dihapus
              permanen. Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              className={cn(buttonVariants({ variant: "destructive" }))}
              onClick={handleDelete}
            >
              {busy ? "Menghapus..." : "Hapus garasi"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
