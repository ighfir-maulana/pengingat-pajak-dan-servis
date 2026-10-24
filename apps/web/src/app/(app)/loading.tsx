import { Skeleton } from "@/components/ui/skeleton";

// Keadaan memuat untuk halaman di grup (app): skeleton berbentuk kartu
// (DESIGN.md bagian 7), tanpa spinner layar penuh.
export default function AppLoading() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-7 w-44" />
      <div className="space-y-3">
        {[0, 1, 2].map((index) => (
          <div key={index} className="space-y-3 rounded-lg border p-4 sm:p-5">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        ))}
      </div>
    </div>
  );
}
