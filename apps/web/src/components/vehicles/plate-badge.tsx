import { formatPlate } from "@garage/shared";

import { cn } from "@/lib/utils";

function parseStnkTag(due: string): { month: string; year: string } | null {
  const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(due);
  if (!match) {
    return null;
  }
  return { month: match[2], year: match[1] };
}

export interface PlateBadgeProps {
  plate: string;
  /** Tanggal STNK 5 tahunan (YYYY-MM-DD) untuk sub-tag masa berlaku. */
  stnkDue?: string | null;
  /** `dark` untuk latar terang, `light` untuk latar navy. */
  variant?: "dark" | "light";
  className?: string;
}

// Pelat nomor bergaya TNKB (DESIGN.md bagian 5.2).
export function PlateBadge({
  plate,
  stnkDue,
  variant = "dark",
  className,
}: PlateBadgeProps) {
  const formatted = formatPlate(plate);
  const expiry = stnkDue ? parseStnkTag(stnkDue) : null;
  const label = expiry
    ? `Plat nomor ${formatted}, berlaku sampai bulan ${expiry.month} tahun ${expiry.year}`
    : `Plat nomor ${formatted}`;

  return (
    <span
      role="img"
      aria-label={label}
      className={cn(
        "inline-flex items-center gap-2 rounded-md border-2 px-3 py-1",
        variant === "dark"
          ? "border-primary bg-primary text-brand"
          : "border-white bg-white text-primary",
        className,
      )}
    >
      <span aria-hidden className="label-plate leading-none whitespace-nowrap">
        {formatted}
      </span>
      {expiry ? (
        <span
          aria-hidden
          className={cn(
            "font-mono text-xs font-semibold",
            variant === "dark" ? "text-plate-tag" : "text-muted-foreground",
          )}
        >
          {expiry.month} • {expiry.year.slice(2)}
        </span>
      ) : null}
    </span>
  );
}
