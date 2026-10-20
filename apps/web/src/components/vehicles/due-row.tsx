import { formatDateId, type DueKind } from "@garage/shared";

import { StatusBadge } from "@/components/vehicles/status-badge";

const KIND_LABEL: Record<DueKind, string> = {
  tax_1y: "Pajak tahunan",
  stnk_5y: "STNK 5 tahunan",
};

// Baris jatuh tempo sesuai DESIGN.md bagian 5: label · tanggal, badge di kanan.
export function DueRow({
  kind,
  due,
  days,
}: {
  kind: DueKind;
  due: string;
  days: number;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <p className="text-sm">
        <span className="font-medium">{KIND_LABEL[kind]}</span>
        <span className="text-muted-foreground"> · {formatDateId(due)}</span>
      </p>
      <StatusBadge days={days} />
    </div>
  );
}
