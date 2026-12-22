import { formatDateId, statusFor, type DueKind } from "@garage/shared";
import Link from "next/link";

import { cn } from "@/lib/utils";

export interface DueListItem {
  key: string;
  garageId: string;
  vehicleId: string;
  kind: DueKind;
  vehicleLabel: string;
  plate: string;
  due: string;
  days: number;
}

const KIND_LABEL: Record<DueKind, string> = {
  tax_1y: "Pajak tahunan",
  stnk_5y: "STNK 5 tahunan",
};

const CHIP_LABEL = {
  aman: "Aman",
  segera: "Segera",
  mendesak: "Mendesak",
  terlambat: "Terlambat",
} as const;

const CHIP_STYLE = {
  aman: "bg-status-aman text-status-aman-foreground",
  segera: "bg-status-segera text-status-segera-foreground",
  mendesak:
    "bg-status-mendesak text-status-mendesak-foreground border-status-mendesak-border",
  terlambat: "bg-status-terlambat text-status-terlambat-foreground",
} as const;

function DueRowLink({ item }: { item: DueListItem }) {
  const status = statusFor(item.days);
  const late = status === "terlambat";
  const urgent = status === "mendesak";

  return (
    <Link
      href={`/garages/${item.garageId}/vehicles/${item.vehicleId}`}
      className="hover:bg-muted/60 focus-visible:ring-ring relative grid min-h-[4.25rem] grid-cols-1 @min-[16rem]:grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-3 border-t px-4 py-3 transition-colors first:border-t-0 focus-visible:ring-2 focus-visible:ring-inset focus-visible:outline-none"
    >
      {late || urgent ? (
        <span
          aria-hidden
          className={cn(
            "absolute inset-y-0 left-0 w-1",
            late ? "bg-status-terlambat-accent" : "bg-status-mendesak-accent",
          )}
        />
      ) : null}
      <span className="leading-none @min-[16rem]:text-center">
        <span
          className={cn(
            "number-lg block",
            late ? "text-destructive" : "text-foreground",
          )}
        >
          {Math.abs(item.days)}
        </span>
        <span className="text-muted-foreground text-xs font-semibold">
          {item.days < 0 ? "hari lalu" : "hari"}
        </span>
      </span>
      <span className="min-w-0">
        <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <span className="font-extrabold">{KIND_LABEL[item.kind]}</span>
          <span
            className={cn(
              "label-md rounded-full border border-transparent px-2.5 py-0.5",
              CHIP_STYLE[status],
            )}
          >
            {CHIP_LABEL[status]}
          </span>
        </span>
        <span className="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span className="bg-primary text-brand rounded-md px-1.5 py-px text-xs font-extrabold tracking-wider">
            {item.plate}
          </span>
          <span className="min-w-0 wrap-anywhere">
            {item.vehicleLabel} · {formatDateId(item.due)}
          </span>
        </span>
      </span>
    </Link>
  );
}

function Group({
  title,
  items,
  danger = false,
}: {
  title: string;
  items: readonly DueListItem[];
  danger?: boolean;
}) {
  if (items.length === 0) {
    return null;
  }
  return (
    <section className="mt-6">
      <h2 className="label-tag text-muted-foreground mb-2 flex justify-between">
        <span>{title}</span>
        <span className={danger ? "text-destructive" : undefined}>
          {items.length}
        </span>
      </h2>
      <div className="bg-card shadow-elev-1 @container overflow-hidden rounded-[1.125rem] border">
        {items.map((item) => (
          <DueRowLink key={item.key} item={item} />
        ))}
      </div>
    </section>
  );
}

// Daftar jatuh tempo berkelompok (DESIGN.md bagian 5.5): Terlambat,
// 30 hari ke depan, Nanti. Item diurutkan dari yang terdekat.
export function DueList({ items }: { items: readonly DueListItem[] }) {
  const sorted = [...items].sort((a, b) => a.days - b.days);
  return (
    <>
      <Group
        title="Terlambat"
        items={sorted.filter((i) => i.days < 0)}
        danger
      />
      <Group
        title="30 hari ke depan"
        items={sorted.filter((i) => i.days >= 0 && i.days <= 30)}
      />
      <Group title="Nanti" items={sorted.filter((i) => i.days > 30)} />
    </>
  );
}
