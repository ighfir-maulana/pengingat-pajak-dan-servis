import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

// Keadaan kosong sesuai DESIGN.md bagian 5 dan 7: ikon 24 px redup, judul
// singkat, satu kalimat bantu, dan satu tombol utama.
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 py-16 text-center",
        className,
      )}
    >
      <Icon className="text-muted-foreground size-6" aria-hidden />
      <div className="max-w-sm space-y-1">
        <p className="text-base font-medium">{title}</p>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
      {action}
    </div>
  );
}
