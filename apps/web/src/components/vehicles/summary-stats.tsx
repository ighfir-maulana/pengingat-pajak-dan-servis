import { cn } from "@/lib/utils";

export interface SummaryCounts {
  terlambat: number;
  mendesak: number;
  aman: number;
}

const STATS = [
  { key: "terlambat", label: "Terlambat", tone: "text-red-300" },
  { key: "mendesak", label: "Mendesak", tone: "text-brand" },
  { key: "aman", label: "Aman", tone: "text-white" },
] as const;

// Tiga kartu ringkasan di pita gelap (DESIGN.md bagian 5.9).
export function SummaryStats({ counts }: { counts: SummaryCounts }) {
  return (
    <ul aria-label="Ringkasan jatuh tempo" className="mt-4 grid grid-cols-3 gap-2">
      {STATS.map((stat) => (
        <li
          key={stat.key}
          className="bg-navy-2 rounded-[0.875rem] border border-slate-700 px-3 py-3 text-center"
        >
          <span className={cn("block text-[1.625rem] leading-[1.875rem] font-extrabold tabular-nums", stat.tone)}>
            {counts[stat.key]}
          </span>
          <span className="text-on-dark text-xs font-semibold">{stat.label}</span>
        </li>
      ))}
    </ul>
  );
}
