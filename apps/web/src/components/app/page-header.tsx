import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

// Judul halaman (DESIGN.md bagian 5.9): satu judul, deskripsi opsional, slot
// aksi di kanan (di mobile turun ke bawah). Tanpa label atas yang mengulang judul.
export function PageHeader({
  title,
  description,
  actions,
  as: Heading = "h1",
  className,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  as?: "h1" | "h2";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-between gap-x-4 gap-y-3",
        className,
      )}
    >
      <div className="min-w-0 space-y-1">
        <Heading className="headline-md md:headline-lg text-primary">
          {title}
        </Heading>
        {description ? (
          <p className="text-muted-foreground text-sm">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="shrink-0">{actions}</div> : null}
    </div>
  );
}
