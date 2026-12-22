import { Skeleton } from "@/components/ui/skeleton";

// Keadaan memuat formulir tambah dan ubah kendaraan (DESIGN.md bagian 7).
export function VehicleFormSkeleton() {
  return (
    <div className="mx-auto max-w-4xl space-y-3" role="status">
      <span className="sr-only">Memuat formulir...</span>
      <Skeleton className="h-6 w-36" />
      <Skeleton className="h-7 w-48" />
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_20rem]">
        <div className="bg-card shadow-elev-1 space-y-5 rounded-[1.25rem] border p-5 sm:p-6">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <div key={index} className="space-y-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-11 w-full" />
            </div>
          ))}
        </div>
        <Skeleton className="hidden h-36 rounded-[1.25rem] lg:block" />
      </div>
    </div>
  );
}
