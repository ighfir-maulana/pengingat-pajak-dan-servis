import { statusFor, type DueStatus } from "@garage/shared";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<DueStatus, string> = {
  aman: "bg-status-aman text-status-aman-foreground border-status-aman-border",
  segera:
    "bg-status-segera text-status-segera-foreground border-status-segera-border",
  mendesak:
    "bg-status-mendesak text-status-mendesak-foreground border-status-mendesak-border",
  terlambat:
    "bg-status-terlambat text-status-terlambat-foreground border-status-terlambat-border",
};

const STATUS_LABELS: Record<DueStatus, string> = {
  aman: "Aman",
  segera: "Segera",
  mendesak: "Mendesak",
  terlambat: "Terlambat",
};

function daysLabel(days: number): string {
  if (days === 0) {
    return "hari ini";
  }
  return `${Math.abs(days)} hari`;
}

// Chip status sesuai DESIGN.md bagian 2 dan 5.4. Selalu memuat teks status.
export function StatusBadge({
  days,
  inactive = false,
}: {
  days: number;
  inactive?: boolean;
}) {
  if (inactive) {
    return (
      <Badge
        variant="outline"
        className="bg-status-nonaktif text-status-nonaktif-foreground border-status-nonaktif-border label-md"
      >
        Nonaktif
      </Badge>
    );
  }

  const status = statusFor(days);
  return (
    <Badge
      variant="outline"
      className={cn("label-md", STATUS_STYLES[status])}
    >
      {STATUS_LABELS[status]} · {daysLabel(days)}
    </Badge>
  );
}
