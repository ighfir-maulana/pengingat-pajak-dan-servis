"use client";

import { formatDateId, type VehicleKind } from "@garage/shared";
import { Check, MoreHorizontal, Plus, Undo2, Wrench } from "lucide-react";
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ServiceFormDialog } from "@/components/vehicles/service-form-dialog";
import { StatusBadge } from "@/components/vehicles/status-badge";
import {
  deleteServiceItem,
  markServiceDone,
  undoServiceDone,
} from "@/lib/actions/service";
import { cn } from "@/lib/utils";

export interface ServiceItemView {
  id: string;
  name: string;
  intervalMonths: number;
  lastDone: string;
  nextDue: string;
  days: number;
  /** Log servis terbaru yang bisa diurungkan, bila ada. */
  undoLogId: string | null;
  /** Tanggal yang dikembalikan bila diurungkan. */
  undoRestoreDue: string | null;
}

type Pending =
  | { kind: "done" | "delete"; item: ServiceItemView }
  | { kind: "undo"; item: ServiceItemView };

// Bagian "Servis rutin" di detail kendaraan (PRD 6.10).
export function ServiceSection({
  vehicleId,
  vehicleKind,
  items,
  inactive,
}: {
  vehicleId: string;
  vehicleKind: VehicleKind;
  items: ServiceItemView[];
  inactive: boolean;
}) {
  const router = useRouter();
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceItemView | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirm() {
    if (!pending) {
      return;
    }
    setBusy(true);
    const { kind, item } = pending;
    const result =
      kind === "done"
        ? await markServiceDone({ itemId: item.id })
        : kind === "undo"
          ? await undoServiceDone({ logId: item.undoLogId ?? "" })
          : await deleteServiceItem({ itemId: item.id });
    setBusy(false);
    setPending(null);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(
      kind === "done"
        ? "Servis dicatat"
        : kind === "undo"
          ? "Servis diurungkan"
          : "Servis dihapus",
    );
    router.refresh();
  }

  const dialogText = pending
    ? pending.kind === "done"
      ? {
          title: "Tandai sudah servis?",
          body: `Servis terakhir dicatat hari ini dan jatuh tempo berikutnya dihitung ulang (${pending.item.intervalMonths} bulan lagi).`,
          action: "Tandai",
        }
      : pending.kind === "undo"
        ? {
            title: "Urungkan servis terakhir?",
            body: `Jatuh tempo dikembalikan ke ${pending.item.undoRestoreDue ? formatDateId(pending.item.undoRestoreDue) : "tanggal sebelumnya"}.`,
            action: "Urungkan",
          }
        : {
            title: `Hapus ${pending.item.name}?`,
            body: "Item dan riwayat servisnya dihapus. Tidak bisa dibatalkan.",
            action: "Hapus",
          }
    : null;

  return (
    <section className="bg-card shadow-elev-1 rounded-2xl border p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="headline-sm flex items-center gap-2">
          <Wrench className="size-4" aria-hidden />
          Servis rutin
        </h3>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setAddOpen(true)}
        >
          <Plus className="size-4" aria-hidden />
          Tambah servis
        </Button>
      </div>

      {items.length === 0 ? (
        <p className="body-sm text-muted-foreground mt-3">
          Belum ada servis rutin. Tambahkan, misalnya ganti oli, agar diingatkan
          H-14 dan H-1 sebelum jatuh tempo.
        </p>
      ) : (
        <ul className="mt-2 divide-y">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3.5"
            >
              <div className="min-w-0">
                <p className="body-md font-semibold">{item.name}</p>
                <p className="body-sm text-muted-foreground">
                  Tiap {item.intervalMonths} bulan · terakhir{" "}
                  {formatDateId(item.lastDone)} · berikutnya{" "}
                  {formatDateId(item.nextDue)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge days={item.days} inactive={inactive} />
                <Button
                  variant="successOutline"
                  size="sm"
                  onClick={() => setPending({ kind: "done", item })}
                >
                  <Check aria-hidden />
                  Sudah servis
                </Button>
                {item.undoLogId ? (
                  <Button
                    variant="undo"
                    size="sm"
                    onClick={() => setPending({ kind: "undo", item })}
                  >
                    <Undo2 className="size-4" aria-hidden />
                    Urungkan
                  </Button>
                ) : null}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Kelola ${item.name}`}
                    >
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => setEditing(item)}>
                      Ubah
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="text-destructive focus:text-destructive"
                      onSelect={() => setPending({ kind: "delete", item })}
                    >
                      Hapus
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </li>
          ))}
        </ul>
      )}

      {addOpen ? (
        <ServiceFormDialog
          open
          onOpenChange={setAddOpen}
          vehicleId={vehicleId}
          vehicleKind={vehicleKind}
          existingNames={items.map((item) => item.name)}
        />
      ) : null}
      {editing ? (
        <ServiceFormDialog
          open
          onOpenChange={(open) => {
            if (!open) {
              setEditing(null);
            }
          }}
          vehicleId={vehicleId}
          vehicleKind={vehicleKind}
          existingNames={[]}
          editing={{
            id: editing.id,
            name: editing.name,
            intervalMonths: editing.intervalMonths,
          }}
        />
      ) : null}

      <AlertDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPending(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{dialogText?.title}</AlertDialogTitle>
            <AlertDialogDescription>{dialogText?.body}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              className={cn(
                buttonVariants({
                  variant:
                    pending?.kind === "delete"
                      ? "destructive"
                      : pending?.kind === "done"
                        ? "success"
                        : "default",
                }),
              )}
              onClick={confirm}
            >
              {dialogText?.action}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
