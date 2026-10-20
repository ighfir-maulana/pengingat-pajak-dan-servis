import { Skeleton } from "@/components/ui/skeleton";

// Keadaan memuat: skeleton berbentuk kartu (DESIGN.md bagian 7).
export default function GarageLoading() {
  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Skeleton className="h-8 w-32" />
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="space-y-3 rounded-lg border p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <Skeleton className="size-9 shrink-0 rounded-full" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3 w-20" />
              </div>
            </div>
            <Skeleton className="h-4 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
