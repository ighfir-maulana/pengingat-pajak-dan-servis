import { formatDateId, type DueKind } from "@garage/shared";

import { MarkPaidButton } from "@/components/vehicles/mark-paid-button";
import { StatusBadge } from "@/components/vehicles/status-badge";

const KIND_LABEL: Record<DueKind, string> = {
  tax_1y: "Pajak tahunan",
  stnk_5y: "STNK 5 tahunan",
};

// Baris jatuh tempo sesuai DESIGN.md bagian 5.8 dan 6.3.
export function DueRow({
  garageId,
  vehicleId,
  kind,
  due,
  days,
  shiftsTax = false,
  inactive = false,
}: {
  garageId: string;
  vehicleId: string;
  kind: DueKind;
  due: string;
  days: number;
  shiftsTax?: boolean;
  inactive?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-4">
      <div className="min-w-0">
        <p className="body-md font-semibold">{KIND_LABEL[kind]}</p>
        <p className="body-sm text-muted-foreground">{formatDateId(due)}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge days={days} inactive={inactive} />
        <MarkPaidButton
          garageId={garageId}
          vehicleId={vehicleId}
          kind={kind}
          dueDate={due}
          shiftsTax={shiftsTax}
        />
      </div>
    </div>
  );
}
