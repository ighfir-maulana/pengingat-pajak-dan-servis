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
  /** Teks pengingat berikutnya, mis. "3 Des (H-7)"; null bila tidak ada. */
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

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 py-2 sm:grid sm:grid-cols-[10rem_1fr]">
      <dt className="text-ink-warm text-sm font-semibold">{label}</dt>
      <dd className="text-primary min-w-0 flex-[1_1_7rem] text-right text-sm wrap-break-word font-bold sm:text-left">
        {children}
      </dd>
    </div>
  );
}

// Kartu jatuh tempo terdekat (DESIGN.md bagian 5.3). Hierarki: sisa hari (besar)
// -> jenis jatuh tempo -> rincian -> aksi.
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
      className="bg-cream border-cream-line rounded-[1.25rem] border p-5 md:p-6"
    >
      <div className="grid grid-cols-1 gap-5 md:grid-cols-[auto_1fr] md:gap-8">
        <div className="md:min-w-44">
          <span className="bg-primary text-brand label-tag inline-block rounded-md px-2.5 py-0.5">
            Paling dekat
          </span>
          <p className="mt-3 flex items-baseline gap-2">
            <span className="number-xl text-primary">{value}</span>
            <span className="text-primary text-lg font-bold">{unit}</span>
          </p>
          <p className="text-primary mt-1 text-base font-extrabold">
            {KIND_LABEL[due.kind]}
          </p>
        </div>

        <div className="border-cream-line md:border-l md:pl-8">
          <dl className="divide-cream-line divide-y">
            <Row label="Kendaraan">
              {due.vehicleLabel} · {due.plate}
            </Row>
            <Row label="Jatuh tempo">{formatDateId(due.due)}</Row>
            <Row label="Pengingat berikutnya">
              {due.nextReminder ?? "Tidak ada lagi"}
            </Row>
          </dl>
          <div className="mt-3 flex md:justify-end">
            <MarkPaidButton
              garageId={garageId}
              vehicleId={due.vehicleId}
              kind={due.kind}
              dueDate={due.due}
              taxDue={due.taxDue}
              tone="dark"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
