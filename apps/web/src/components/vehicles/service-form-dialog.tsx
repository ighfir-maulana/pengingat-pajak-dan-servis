"use client";

import {
  SERVICE_PRESETS,
  todayJakarta,
  type VehicleKind,
} from "@garage/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addServiceItem, updateServiceItem } from "@/lib/actions/service";

export interface ServiceFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicleId: string;
  vehicleKind: VehicleKind;
  /** Nama yang sudah dipakai, agar saran tidak ditawarkan dua kali. */
  existingNames: readonly string[];
  /** Bila ada, dialog dalam mode ubah. */
  editing?: { id: string; name: string; intervalMonths: number };
}

// Tambah atau ubah item servis. Saran bawaan mengisi nama dan interval, yang
// tetap bisa diubah (DECISIONS Q-04).
export function ServiceFormDialog({
  open,
  onOpenChange,
  vehicleId,
  vehicleKind,
  existingNames,
  editing,
}: ServiceFormDialogProps) {
  const router = useRouter();
  const [name, setName] = useState(editing?.name ?? "");
  const [months, setMonths] = useState(String(editing?.intervalMonths ?? 6));
  const [lastDone, setLastDone] = useState(todayJakarta());
  const [hint, setHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const taken = new Set(existingNames.map((n) => n.toLowerCase()));
  const suggestions = SERVICE_PRESETS[vehicleKind].filter(
    (preset) => !taken.has(preset.name.toLowerCase()),
  );

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    const intervalMonths = Number(months);
    const result = editing
      ? await updateServiceItem({
          itemId: editing.id,
          name,
          intervalMonths,
        })
      : await addServiceItem({ vehicleId, name, intervalMonths, lastDone });
    setBusy(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }
    toast.success(editing ? "Servis diperbarui" : "Servis ditambahkan");
    onOpenChange(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Ubah servis" : "Tambah servis rutin"}</DialogTitle>
          <DialogDescription>
            Jatuh tempo dihitung dari servis terakhir ditambah interval.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!editing && suggestions.length > 0 ? (
            <div className="space-y-2">
              <Label>Saran</Label>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((preset) => (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => {
                      setName(preset.name);
                      setMonths(String(preset.intervalMonths));
                      setHint(preset.hint);
                    }}
                    className="hover:bg-muted focus-visible:ring-ring rounded-full border px-3 py-1.5 text-sm font-semibold focus-visible:ring-2 focus-visible:outline-none"
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
              {hint ? (
                <p className="text-muted-foreground text-xs">{hint}</p>
              ) : null}
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="service-name">Nama servis</Label>
            <Input
              id="service-name"
              value={name}
              maxLength={60}
              placeholder="Ganti oli mesin"
              onChange={(event) => setName(event.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="service-months">Interval (bulan)</Label>
              <Input
                id="service-months"
                type="number"
                min={1}
                max={120}
                inputMode="numeric"
                value={months}
                onChange={(event) => setMonths(event.target.value)}
                required
              />
            </div>
            {editing ? null : (
              <div className="space-y-2">
                <Label htmlFor="service-last">Servis terakhir</Label>
                <Input
                  id="service-last"
                  type="date"
                  max={todayJakarta()}
                  value={lastDone}
                  onChange={(event) => setLastDone(event.target.value)}
                  required
                />
              </div>
            )}
          </div>

          <p className="text-muted-foreground text-xs">
            Interval hanya patokan waktu. Ikuti buku servis kendaraanmu bila
            berbeda.
          </p>

          {error ? (
            <p className="text-destructive text-sm" role="alert">
              {error}
            </p>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button type="submit" variant="accent" disabled={busy}>
              {busy ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
