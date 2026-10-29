import { Skeleton } from "@/components/ui/skeleton";

// Keadaan memuat: chip ringkasan, kartu kendaraan, lalu panel kanan
// (DESIGN.md bagian 6.2 dan 7).
export default function GarageLoading() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Skeleton className="h-6 w-28 rounded-full" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
        <Skeleton className="hidden h-11 w-36 md:block" />
      </div>

      <div className="grid gap-4 lg:grid-cols-12 lg:gap-6">
        <div className="grid gap-4 md:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
          {[0, 1].map((index) => (
            <div
              key={index}
              className="bg-card shadow-elev-1 rounded-2xl border p-4 sm:p-6"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="h-9 w-40 rounded-md" />
                <Skeleton className="h-4 w-24" />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-5 w-24 rounded-full" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-5 w-24 rounded-full" />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-4 lg:col-span-7">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-56 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
