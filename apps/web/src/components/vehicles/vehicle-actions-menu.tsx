"use client";

import { MoreVertical } from "lucide-react";
import Link from "next/link";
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
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { deleteVehicle, setVehicleActive } from "@/lib/actions/vehicles";
import { cn } from "@/lib/utils";

// Menu titik tiga di PageHeader (DESIGN.md bagian 6.3).
export function VehicleActionsMenu({
  garageId,
  vehicleId,
  label,
  active,
  isOwner,
}: {
  garageId: string;
  vehicleId: string;
  label: string;
  active: boolean;
  isOwner: boolean;
}) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleToggle() {
    const result = await setVehicleActive({
      garageId,
      vehicleId,
      active: !active,
    });

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success(active ? "Kendaraan dinonaktifkan" : "Kendaraan diaktifkan");
    router.refresh();
  }

  async function handleDelete() {
    setBusy(true);
    const result = await deleteVehicle({ garageId, vehicleId });
    setBusy(false);
    setConfirmOpen(false);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success("Kendaraan dihapus");
    router.push(`/garages/${garageId}`);
    router.refresh();
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="size-11"
            aria-label="Aksi kendaraan"
          >
            <MoreVertical className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link href={`/garages/${garageId}/vehicles/${vehicleId}/edit`}>
              Ubah
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={handleToggle}>
            {active ? "Nonaktifkan" : "Aktifkan"}
          </DropdownMenuItem>
          {isOwner ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onSelect={() => setConfirmOpen(true)}
              >
                Hapus
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus kendaraan?</AlertDialogTitle>
            <AlertDialogDescription>
              {label} dan seluruh riwayatnya akan dihapus permanen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              className={cn(buttonVariants({ variant: "destructive" }))}
              onClick={handleDelete}
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
