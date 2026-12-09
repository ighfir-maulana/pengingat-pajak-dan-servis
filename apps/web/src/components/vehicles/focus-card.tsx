import { formatDateId, type DueKind } from "@garage/shared";

import { MarkPaidButton } from "@/components/vehicles/mark-paid-button";

const KIND_LABEL: Record<DueKind, string> = {
  tax_1y: "Pajak tahunan",
  stnk_5y: "STNK 5 tahunan",
};

export interface FocusDue {
  vehicleId: string;
  kind: DueKind;
  vehicleLabel: string;
  plate: string;
  due: string;
  days: number;
  /** Tanggal pajak tahunan kendaraan itu (untuk aturan geser PRD 6.6). */
  taxDue: string;
  /** Teks pengingat berikutnya, mis. "besok, H-3"; null bila tidak ada. */
  nextReminder: string | null;
}

function daysText(days: number): { value: string; unit: string } {
  if (days < 0) {
    return { value: String(Math.abs(days)), unit: "hari lalu" };
  }
  if (days === 0) {
    return { value: "0", unit: "hari ini" };
  }
  return { value: String(days), unit: "hari lagi" };
}

// Kartu jatuh tempo terdekat (DESIGN.md bagian 5.3): elemen pertama dasbor.
export function FocusCard({
  garageId,
  due,
}: {
  garageId: string;
  due: FocusDue;
}) {
  const { value, unit } = daysText(due.days);

  return (
    <section
      aria-label="Jatuh tempo terdekat"
      className="bg-cream border-cream-line shadow-[0_14px_28px_-10px_rgba(15,23,42,0.35)] rounded-[1.25rem] border p-5"
    >
      <span className="bg-primary text-brand label-tag inline-block rounded-md px-2.5 py-0.5">
        Paling dekat
      </span>
      <p className="mt-3 flex items-baseline gap-2">
        <span className="number-xl text-primary">{value}</span>
        <span className="text-primary text-lg font-bold">{unit}</span>
      </p>
      <p className="text-ink-warm mt-1.5 text-sm">
        <strong>{KIND_LABEL[due.kind]}</strong> · {due.vehicleLabel} ·{" "}
        {due.plate}
        <br />
        Jatuh tempo {formatDateId(due.due)}
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-ink-warm text-xs font-semibold">
          {due.nextReminder
            ? `Pengingat berikutnya: ${due.nextReminder}`
            : "Tidak ada pengingat terjadwal lagi."}
        </p>
        <MarkPaidButton
          garageId={garageId}
          vehicleId={due.vehicleId}
          kind={due.kind}
          dueDate={due.due}
          taxDue={due.taxDue}
          tone="dark"
        />
      </div>
    </section>
  );
}
