import { Skeleton } from "@/components/ui/skeleton";

// Keadaan memuat halaman detail kendaraan (DESIGN.md bagian 7).
export default function VehicleLoading() {
  return (
    <div className="space-y-4" role="status">
      <span className="sr-only">Memuat kendaraan...</span>
      <Skeleton className="h-6 w-36" />
      <Skeleton className="h-10 w-44" />
      <Skeleton className="h-7 w-56" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
        <Skeleton className="h-64 rounded-2xl lg:col-span-7" />
        <Skeleton className="h-64 rounded-2xl lg:col-span-5" />
      </div>
    </div>
  );
}
