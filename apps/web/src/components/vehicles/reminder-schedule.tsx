import { formatShortDateId, type DueKind } from "@garage/shared";

export interface ReminderScheduleItem {
  /** Kunci unik baris: kendaraan + jenis + offset + tanggal pengingat. */
  id: string;
  remindOn: string;
  plate: string;
  kind: DueKind;
  offsetDays: number;
}

const KIND_LABEL: Record<DueKind, string> = {
  tax_1y: "Pajak",
  stnk_5y: "STNK",
};

// Jadwal pengingat pada dasbor (DESIGN.md bagian 6.2). Daftar ini turunan dari
// tanggal jatuh tempo; pengiriman sebenarnya tetap dilakukan worker.
export function ReminderSchedule({
  items,
}: {
  items: readonly ReminderScheduleItem[];
}) {
  return (
    <section className="bg-card shadow-elev-1 rounded-2xl border p-4 sm:p-6">
      <h2 className="headline-sm">Jadwal pengingat</h2>
      <p className="body-sm text-muted-foreground mt-1">
        Tiga tahap: H-30, H-7, dan H-1.
      </p>

      {items.length === 0 ? (
        <p className="body-sm text-muted-foreground bg-muted mt-3 rounded-lg px-3 py-4 text-center">
          Belum ada jadwal pengingat.
        </p>
      ) : (
        <ul className="mt-2 divide-y">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2"
            >
              <time
                dateTime={item.remindOn}
                className="body-sm w-14 shrink-0 font-semibold tabular-nums"
              >
                {formatShortDateId(item.remindOn)}
              </time>
              <span className="font-mono label-md shrink-0">{item.plate}</span>
              <span className="body-sm text-muted-foreground">
                {KIND_LABEL[item.kind]}
              </span>
              <span
                className="ml-auto shrink-0 rounded-full px-2 py-0.5 text-xs font-bold text-white"
                style={{ background: "#006c4a" }}
              >
                H-{item.offsetDays}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
