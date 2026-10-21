import { statusFor, type DueStatus } from "@garage/shared";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<DueStatus, string> = {
  aman: "bg-status-aman text-status-aman-foreground",
  segera: "bg-status-segera text-status-segera-foreground",
  mendesak: "bg-status-mendesak text-status-mendesak-foreground",
  terlambat: "bg-status-terlambat text-status-terlambat-foreground",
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

// Badge status sesuai DESIGN.md bagian 2 dan 5.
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
        className="bg-muted text-muted-foreground shrink-0 border-transparent"
      >
        Nonaktif
      </Badge>
    );
  }

  const status = statusFor(days);
  return (
    <Badge
      variant="outline"
      className={cn("shrink-0 border-transparent", STATUS_STYLES[status])}
    >
      {STATUS_LABELS[status]} · {daysLabel(days)}
    </Badge>
  );
}
